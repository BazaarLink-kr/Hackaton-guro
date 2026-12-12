/**
 * 3단계 — 성분·표기·규제 체크리스트.
 * 금지성분 DB로 자동 판정하지 않는다(사실 기반 원칙). 사람이 항목별로 점검하고 상태·메모를 남긴다.
 * 상태: PENDING(미점검) / NEEDS_REVIEW(확인 필요) / CLEAR(통과)
 */

export const COMPLIANCE_STATUSES = ["PENDING", "NEEDS_REVIEW", "CLEAR"] as const;
export type ComplianceStatus = (typeof COMPLIANCE_STATUSES)[number];

export const COMPLIANCE_LABEL: Record<ComplianceStatus, string> = {
  PENDING: "미점검",
  NEEDS_REVIEW: "확인 필요",
  CLEAR: "통과",
};

export type ComplianceItem = { key: string; label: string; hint: string };

/** 일본 화장품 수출 시 기본 점검 항목 (제품 단위) */
export const COMPLIANCE_ITEMS: ComplianceItem[] = [
  {
    key: "ingredients_ja",
    label: "전성분 일본어 표기",
    hint: "全成分을 일본 표시명칭(INCI 대응)으로 준비했는지",
  },
  {
    key: "prohibited_ingredients",
    label: "배합 금지·제한 성분",
    hint: "化粧品基準의 배합금지(ネガティブリスト)·제한 성분 해당 여부와 배합량",
  },
  {
    key: "quasi_drug",
    label: "화장품 / 의약부외품 구분",
    hint: "미백·여드름 예방 등 효능 표방 시 医薬部外品 승인 필요 여부",
  },
  {
    key: "claims",
    label: "효능 표현 (약기법)",
    hint: "化粧品 56개 효능 범위 밖 표현(치료·재생·즉효 등)이 제안서·자료에 없는지",
  },
  {
    key: "label_importer",
    label: "일본 표시 라벨·수입판매업자",
    hint: "製造販売業者 표기, 일본어 라벨(용량·사용법·주의사항) 준비 주체",
  },
  {
    key: "documents",
    label: "수출 서류·성분 증빙",
    hint: "성분표·시험성적서·제조증명 등 바이어 요청 시 제출 가능 여부",
  },
];

export const COMPLIANCE_ITEM_KEYS = COMPLIANCE_ITEMS.map((i) => i.key);

export type ComplianceRow = { item: string; status: ComplianceStatus };

export type ComplianceSummary = {
  status: ComplianceStatus;
  clear: number;
  needsReview: number;
  pending: number;
  total: number;
};

/**
 * 전체 상태: 확인 필요가 하나라도 있으면 NEEDS_REVIEW,
 * 아니면 미점검(기록 없음 포함)이 있으면 PENDING, 모두 통과면 CLEAR.
 */
export function summarizeCompliance(rows: ComplianceRow[]): ComplianceSummary {
  const byItem = new Map(rows.filter((r) => COMPLIANCE_ITEM_KEYS.includes(r.item)).map((r) => [r.item, r.status]));
  const statuses = COMPLIANCE_ITEM_KEYS.map((k) => byItem.get(k) ?? "PENDING");
  const count = (s: ComplianceStatus) => statuses.filter((x) => x === s).length;
  const needsReview = count("NEEDS_REVIEW");
  const pending = count("PENDING");
  return {
    status: needsReview > 0 ? "NEEDS_REVIEW" : pending > 0 ? "PENDING" : "CLEAR",
    clear: count("CLEAR"),
    needsReview,
    pending,
    total: statuses.length,
  };
}

/**
 * 일본어 제안서에서 약기법상 화장품이 쓰기 어려운 표현을 찾는다 (경고용, 판정 아님).
 * 각 항목: 찾을 정규식 + 이유.
 */
const CLAIM_RISKS: { re: RegExp; reason: string }[] = [
  { re: /治る|治す|治療|完治|治癒/, reason: "치료 표현 — 의약품 효능" },
  { re: /(シミ|シワ|ニキビ|毛穴|くすみ)が?(消え|なくな|除去)/, reason: "증상 소멸 표현" },
  { re: /再生|若返|細胞/, reason: "재생·세포 작용 표현" },
  { re: /アトピー|皮膚炎|湿疹/, reason: "질환명 언급" },
  { re: /即効|速攻|すぐに効/, reason: "즉효성 표현" },
  { re: /副作用(が|は)?(ない|なし|ゼロ)|絶対|100%安全|完全に安全/, reason: "안전성 단정 표현" },
  { re: /美白/, reason: "미백 — 의약부외품 승인 없으면 사용 불가" },
  { re: /殺菌|抗菌|抗炎症/, reason: "약리 작용 표현" },
];

export type ClaimHit = { line: string; reasons: string[] };

export function findClaimRisks(text: string): ClaimHit[] {
  return text
    .split("\n")
    .map((line) => ({ line: line.trim(), reasons: CLAIM_RISKS.filter((c) => c.re.test(line)).map((c) => c.reason) }))
    .filter((h) => h.reasons.length > 0);
}
