import type { Category } from "./types";
import { htmlToText } from "./html-text";

// ───────── 제품 페이지 HTML → 제품 정보 필드 (규칙 기반, 외부 API 없음) ─────────
// 원칙: 페이지에 실제로 있는 표현만 사용. 일본어 변환은 아래 사전에 있는 용어만(번역 추측 없음).

export type ProductField =
  "name" | "nameJa" | "brand" | "category" | "keyFunctions" | "keyIngredients" | "targetAge" | "targetNeeds";

export type ExtractedProduct = Record<ProductField, string> & {
  evidence: { field: ProductField; source: string; translated: boolean }[];
};

/** 성분: [페이지 표기(정규식), 일본어] — 위에서부터 우선 */
const INGREDIENTS: [RegExp, string][] = [
  [/아스코빅\s?애씨드|아스코르브산|순수\s?비타민\s?C/i, "アスコルビン酸(純粋ビタミンC)"],
  [/비타민\s?C\s?유도체/i, "ビタミンC誘導体"],
  [/나이아신아마이드/, "ナイアシンアミド"],
  [/히알루론산|하이알루로닉/, "ヒアルロン酸"],
  [/세라마이드/, "セラミド"],
  [/판테놀/, "パンテノール"],
  [/레티놀/, "レチノール"],
  [/레티날/, "レチナール"],
  [/바쿠치올/, "バクチオール"],
  [/글루타티온/, "グルタチオン"],
  [/(알파-?)?비사보롤/, "ビサボロール"],
  [/마데카소사이드/, "マデカッソシド"],
  [/병풀|시카(?!고)|센텔라/, "ツボクサエキス(CICA)"],
  [/펩타이드/, "ペプチド"],
  [/콜라겐/, "コラーゲン"],
  [/아데노신/, "アデノシン"],
  [/알부틴/, "アルブチン"],
  [/트라넥삼산/, "トラネキサム酸"],
  [/살리실산|BHA/, "サリチル酸(BHA)"],
  [/AHA/, "AHA"],
  [/PHA/, "PHA"],
  [/티트리/, "ティーツリー"],
  [/어성초/, "ドクダミ"],
  [/프로폴리스/, "プロポリス"],
  [/스쿠알란/, "スクワラン"],
  [/갈락토미세스/, "ガラクトミセス"],
  [/녹차\s?추출물|녹차수/, "緑茶エキス"],
  [/쌀\s?추출물|쌀겨/, "コメエキス"],
  [/인체줄기세포배양액/, "ヒト幹細胞培養液"],
  [/토코페롤|비타민\s?E/, "トコフェロール(ビタミンE)"],
  [/알로에/, "アロエ"],
  [/스네일|달팽이/, "カタツムリ粘液"],
  [/마치현|쇠비름/, "スベリヒユエキス"],
  [/연어\s?(PDRN)?|PDRN/, "PDRN"],
];

/** 기능: [페이지 표기, 일본어] */
const FUNCTIONS: [RegExp, string][] = [
  [/미백\s?기능성/, "美白機能性化粧品(韓国)"],
  [/주름\s?개선\s?기능성/, "シワ改善機能性化粧品(韓国)"],
  [/SPF\s?\d+|PA\+|자외선\s?차단\s?기능/i, "紫外線カット"],
  [/미백|브라이트닝|맑은\s?피부\s?톤|피부\s?톤/, "トーンケア・ブライトニング"],
  [/주름|탄력/, "ハリ・弾力ケア"],
  [/보습|수분/, "保湿"],
  [/진정/, "鎮静ケア"],
  [/트러블|여드름/, "肌荒れケア"],
  [/장벽/, "バリアケア"],
  [/각질/, "角質ケア"],
  [/모공/, "毛穴ケア"],
  [/피지/, "皮脂ケア"],
  [/항산화|산화/, "抗酸化"],
];

/** 카테고리: 제품명 키워드 → CATEGORY_OPTIONS.value (위에서부터 먼저 맞는 것) */
const CATEGORY_KEYWORDS: [RegExp, Category][] = [
  [
    /쿠션|파운데이션|컨실러|프라이머|립|틴트|아이섀도|섀도우|마스카라|아이라이너|블러셔|치크|cushion|foundation|concealer|lip|tint|mascara/i,
    "makeup",
  ],
  [/마스크|패드|팩|패치|mask|pad/i, "mask_special"],
  [/클렌[징저]|폼|cleans/i, "cleansing"],
  [/시카|더마|cica|derma|여드름|트러블|민감/i, "derma_functional"],
  [
    /앰플|세럼|에센스|토너|스킨(?!케어)|로션|에멀[전젼]|크림|선크림|선스틱|선세럼|선케어|미스트|오일|ampoule|serum|essence|toner|lotion|emulsion|cream|sun/i,
    "skincare",
  ],
];

/** 주의사항·사용법·시험 대상·다른 제품 비교처럼 이 제품의 성분/기능/타겟이 아닌 문맥 */
const NOISE =
  /주의|중단|따가움|붉어짐|함께\s?사용|사용하는\s?것이|피험자|시험|임상|자료상\s?대상|\d+\s?명|다른가요|비교|와\s?달리|과\s?달리/;
/** 성분 구성 문장 신호 */
const COMPOSITION = /담은|담았|함유|배합|넣은|넣었|성분|포뮬러|formula/i;

type JsonLd = Record<string, unknown>;

function jsonLdNodes(html: string): JsonLd[] {
  const out: JsonLd[] = [];
  const visit = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === "object") {
      const o = v as JsonLd;
      out.push(o);
      if (o["@graph"]) visit(o["@graph"]);
    }
  };
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      visit(JSON.parse(m[1]));
    } catch {
      /* 깨진 JSON-LD는 무시 */
    }
  }
  return out;
}

const typeIs = (o: JsonLd, t: string) => ([] as unknown[]).concat(o["@type"] ?? []).includes(t);
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const meta = (html: string, key: string) =>
  [...html.matchAll(/<meta\s[^>]*>/gi)]
    .map((m) => m[0])
    .find((t) => new RegExp(`(?:property|name)=["']${key}["']`, "i").test(t))
    ?.match(/content=["']([^"']*)["']/i)?.[1]
    ?.trim() ?? "";

/** "제품명 | 사이트명", "제품명 - 사이트명" 형태에서 사이트명 제거 */
const cleanTitle = (t: string, site: string) => {
  const parts = t
    .split(/\s+[|·\-–—]\s+|\s+I\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const kept = parts.filter((p) => !site || !p.includes(site) || p.length > site.length + 6);
  return (kept[0] ?? t).trim();
};

const short = (s: string, n = 90) => (s.length > n ? s.slice(0, n) + "…" : s);

export function extractProductByRules(html: string): ExtractedProduct {
  const ev: ExtractedProduct["evidence"] = [];
  const nodes = jsonLdNodes(html);
  const product = nodes.find((n) => typeIs(n, "Product"));
  const page = nodes.find((n) => typeIs(n, "WebPage") || typeIs(n, "ItemPage"));
  const org = nodes.find((n) => typeIs(n, "Organization") || typeIs(n, "Brand"));
  const siteName = meta(html, "og:site_name") || str(org?.name);

  // 제품명: Product → WebPage → og:title → h1
  const h1 =
    html
      .match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]
      ?.replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim() ?? "";
  const nameCandidates: [string, string][] = [
    [str(product?.name), "구조화 데이터(Product)"],
    [str(page?.name), "구조화 데이터(WebPage)"],
    [meta(html, "og:title"), "og:title"],
    [h1, "h1 제목"],
  ];
  let name = "";
  for (const [c, src] of nameCandidates) {
    const v = cleanTitle(c, siteName);
    // 사이트 공통 제목(사이트명만 있거나 제품 키워드가 없는 슬로건)은 건너뜀
    if (
      v &&
      v !== siteName &&
      !(src === "og:title" && v.includes(siteName) && !CATEGORY_KEYWORDS.some(([re]) => re.test(v)))
    ) {
      name = v;
      ev.push({ field: "name", source: `${src}: ${short(c)}`, translated: false });
      break;
    }
  }

  // 브랜드: Product.brand → Organization → og:site_name
  const brandRaw = product?.brand;
  const brand =
    (typeof brandRaw === "object" && brandRaw ? str((brandRaw as JsonLd).name) : str(brandRaw)) ||
    str(org?.name) ||
    siteName;
  if (brand) ev.push({ field: "brand", source: `구조화 데이터·사이트명: ${brand}`, translated: false });

  // 본문 문장 줄만 사용 (메뉴처럼 짧은 줄·이미지 설명 제외)
  const text = htmlToText(html);
  const bodyStart = text.indexOf("[body]");
  const lines = text
    .slice(bodyStart < 0 ? 0 : bodyStart)
    .split("\n")
    .map((l) => l.replace(/\[이미지:[^\]]*\]/g, "").trim())
    .filter((l) => l.length >= 20);
  const productDesc = str(product?.description);
  if (productDesc) lines.unshift(productDesc);

  // 카테고리: 제품명 우선
  const category = name ? (CATEGORY_KEYWORDS.find(([re]) => re.test(name))?.[1] ?? "") : "";
  if (category) ev.push({ field: "category", source: `제품명 키워드: ${name}`, translated: false });

  // 성분: 성분 구성 문장("담은/함유" + 사전 성분이 가장 많은 문장 2개)에서만, 함량(%)이 바로 뒤에 있으면 포함.
  // 전성분 목록은 미량 성분까지 나열되므로, 강조 문장이 없을 때만 사용
  const hits = (l: string) => INGREDIENTS.filter(([re]) => re.test(l)).length;
  const candidates = lines.filter((l) => COMPOSITION.test(l) && !NOISE.test(l) && hits(l) > 0);
  const highlights = candidates.filter((l) => !/전성분/.test(l));
  const compLines = (highlights.length ? highlights : candidates).sort((a, b) => hits(b) - hits(a)).slice(0, 2);
  const found: { text: string; line: number; pos: number }[] = [];
  for (const [re, ja] of INGREDIENTS) {
    const li = compLines.findIndex((l) => re.test(l));
    if (li < 0) continue;
    const line = compLines[li];
    const m = line.match(new RegExp(`(?:${re.source})[^,.、·%\\d]{0,6}?(\\d+(?:\\.\\d+)?)\\s?%`, re.flags));
    found.push({ text: m ? `${ja} ${m[1]}%` : ja, line: li, pos: line.search(re) });
  }
  // 페이지에 나온 순서대로 (최대 8개)
  const ingredients = found
    .sort((a, b) => a.line - b.line || a.pos - b.pos)
    .slice(0, 8)
    .map((f) => f.text);
  for (const li of new Set(found.map((f) => f.line)))
    ev.push({ field: "keyIngredients", source: short(compLines[li]), translated: true });

  // 기능: 사전 용어, 중복 개념은 하나만 (기능성 인증 > 일반 표현)
  const cleanLines = lines.filter((l) => !NOISE.test(l));
  const functions: string[] = [];
  for (const [re, ja] of FUNCTIONS) {
    const line = cleanLines.find((l) => re.test(l));
    if (!line) continue;
    if (ja === "トーンケア・ブライトニング" && functions.includes("美白機能性化粧品(韓国)")) continue;
    if (ja === "ハリ・弾力ケア" && functions.includes("シワ改善機能性化粧品(韓国)")) continue;
    if (ja === "抗酸化" && !/항산화/.test(line)) continue; // "산화 방지" 문맥만 있는 경우 제외
    functions.push(ja);
    ev.push({ field: "keyFunctions", source: short(line), translated: true });
    if (functions.length >= 6) break;
  }

  // 타겟 연령: 본문 문장에 "20대·30대" 등이 명시된 경우만
  const ages = [
    ...new Set(cleanLines.flatMap((l) => [...l.matchAll(/([1-6]0)\s?대/g)].map((m) => Number(m[1])))),
  ].sort();
  const targetAge = ages.length ? (ages.length === 1 ? `${ages[0]}代` : `${ages[0]}〜${ages[ages.length - 1]}代`) : "";
  if (targetAge)
    ev.push({
      field: "targetAge",
      source: short(cleanLines.find((l) => /[1-6]0\s?대/.test(l)) ?? ""),
      translated: true,
    });

  return {
    name,
    nameJa: "",
    brand,
    category,
    keyFunctions: functions.join("、"),
    keyIngredients: ingredients.join("、"),
    targetAge,
    targetNeeds: "",
    evidence: ev,
  };
}
