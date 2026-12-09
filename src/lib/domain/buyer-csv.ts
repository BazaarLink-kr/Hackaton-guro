import { buyerSchema } from "./outreach";

/** RFC 4180 CSV 파서: 따옴표·쉼표·줄바꿈·"" 이스케이프·BOM 처리. 빈 줄은 건너뜀 */
export function parseCsv(text: string): string[][] {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  const endRow = () => {
    row.push(field);
    if (row.some((c) => c.trim() !== "")) rows.push(row);
    row = [];
    field = "";
  };

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      endRow();
    } else field += ch;
  }
  if (field !== "" || row.length > 0) endRow();
  return rows;
}

const escapeCell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
export const toCsv = (rows: string[][]) => rows.map((r) => r.map(escapeCell).join(",")).join("\r\n");

export type BuyerCsvField =
  | "companyName"
  | "companyNameJa"
  | "segment"
  | "contactName"
  | "email"
  | "website"
  | "region"
  | "source"
  | "notes";

/** 열 정의: 첫 번째 헤더가 템플릿에 쓰이고, 나머지는 허용 별칭 */
export const BUYER_CSV_COLUMNS: { field: BuyerCsvField; headers: string[] }[] = [
  { field: "companyName", headers: ["회사명", "companyName", "company"] },
  { field: "companyNameJa", headers: ["회사명(일본어)", "회사명 (일본어)", "companyNameJa", "会社名"] },
  { field: "segment", headers: ["세그먼트", "segment"] },
  { field: "contactName", headers: ["담당자", "contactName", "contact"] },
  { field: "email", headers: ["이메일", "email"] },
  { field: "website", headers: ["웹사이트", "website", "url"] },
  { field: "region", headers: ["지역", "region"] },
  { field: "source", headers: ["출처", "확보 경로", "source"] },
  { field: "notes", headers: ["메모", "notes", "note"] },
];

export const BUYER_IMPORT_LIMIT = 500;

const norm = (h: string) => h.replace(/\s+/g, "").toLowerCase();

/** 업로드용 템플릿 (Excel 호환을 위해 다운로드 시 BOM을 붙임) */
export function buyerCsvTemplate(exampleSegment = "") {
  return toCsv([
    BUYER_CSV_COLUMNS.map((c) => c.headers[0]),
    ["[예시] 주식회사 샘플", "株式会社サンプル", exampleSegment, "山田 太郎", "buyer@example.jp", "https://example.jp", "東京", "전시회 상담회", ""],
  ]);
}

export type BuyerRowInput = Record<BuyerCsvField, string>;

export type ParsedBuyerRow = {
  line: number; // CSV 상의 행 번호 (헤더 = 1)
  values: BuyerRowInput;
  segmentId: string | null;
  errors: string[];
  existing: boolean; // DB에 같은 회사명이 있음
};

export type ParseBuyerCsvResult =
  | { ok: false; error: string }
  | { ok: true; rows: ParsedBuyerRow[]; unknownHeaders: string[] };

/**
 * CSV 텍스트 → 행별 검증 결과.
 * 세그먼트는 이름으로 매칭하고, 파일 내 회사명 중복은 오류, DB 중복은 existing으로 표시.
 */
export function parseBuyerCsv(
  text: string,
  segments: { id: string; name: string }[],
  existingNames: Iterable<string> = [],
): ParseBuyerCsvResult {
  const table = parseCsv(text);
  if (table.length === 0) return { ok: false, error: "CSV가 비어 있습니다." };

  const [header, ...body] = table;
  const colIndex = new Map<BuyerCsvField, number>();
  const unknownHeaders: string[] = [];
  header.forEach((h, i) => {
    const col = BUYER_CSV_COLUMNS.find((c) => c.headers.some((x) => norm(x) === norm(h)));
    if (col && !colIndex.has(col.field)) colIndex.set(col.field, i);
    else if (h.trim()) unknownHeaders.push(h.trim());
  });
  if (!colIndex.has("companyName") || !colIndex.has("segment"))
    return { ok: false, error: "헤더에 '회사명'과 '세그먼트' 열이 필요합니다. 템플릿을 내려받아 확인하세요." };
  if (body.length === 0) return { ok: false, error: "데이터 행이 없습니다." };
  if (body.length > BUYER_IMPORT_LIMIT)
    return { ok: false, error: `한 번에 최대 ${BUYER_IMPORT_LIMIT}행까지 업로드할 수 있습니다. (현재 ${body.length}행)` };

  const segByName = new Map(segments.map((s) => [norm(s.name), s.id]));
  const existing = new Set([...existingNames].map(norm));
  const seen = new Map<string, number>();

  const rows = body.map((cells, idx): ParsedBuyerRow => {
    const line = idx + 2;
    const values = Object.fromEntries(
      BUYER_CSV_COLUMNS.map(({ field }) => {
        const i = colIndex.get(field);
        return [field, i === undefined ? "" : (cells[i] ?? "").trim()];
      }),
    ) as BuyerRowInput;

    const errors: string[] = [];
    const segmentId = values.segment ? (segByName.get(norm(values.segment)) ?? null) : null;
    if (!values.segment) errors.push("세그먼트를 입력하세요.");
    else if (!segmentId) errors.push(`세그먼트 '${values.segment}'을(를) 찾을 수 없습니다.`);

    const parsed = buyerSchema.safeParse(toBuyerInput(values, segmentId ?? "-"));
    if (!parsed.success) errors.push(...parsed.error.issues.map((i) => i.message));

    const key = norm(values.companyName);
    if (key) {
      const first = seen.get(key);
      if (first !== undefined) errors.push(`회사명이 ${first}행과 중복됩니다.`);
      else seen.set(key, line);
    }
    return { line, values, segmentId, errors, existing: !!key && existing.has(key) };
  });

  return { ok: true, rows, unknownHeaders };
}

export function toBuyerInput(v: BuyerRowInput, segmentId: string) {
  return {
    companyName: v.companyName,
    companyNameJa: v.companyNameJa,
    segmentId,
    contactName: v.contactName,
    email: v.email,
    website: v.website,
    region: v.region,
    source: v.source,
    notes: v.notes,
  };
}

/** 파일 바이트 → 텍스트: UTF-8 우선, 실패 시 Excel 한글(CP949/EUC-KR) */
export function decodeCsvBytes(buf: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder("euc-kr").decode(buf);
  }
}
