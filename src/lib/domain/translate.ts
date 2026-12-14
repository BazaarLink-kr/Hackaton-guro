/** 한국어 → 일본어 번역 (Google 번역 무료 엔드포인트 응답 파싱·URL 생성). 결과는 사용자가 확인·수정하는 보조값 */

const enc = (text: string) => encodeURIComponent(text);

/** 서버에서 호출하는 비공식 무료 엔드포인트 */
export const googleTranslateApiUrl = (text: string) =>
  `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=ja&dt=t&q=${enc(text)}`;

/** 자동 번역 실패 시 직접 확인용 링크 */
export const googleTranslatePageUrl = (text: string) =>
  `https://translate.google.com/?sl=ko&tl=ja&op=translate&text=${enc(text)}`;
export const papagoPageUrl = (text: string) => `https://papago.naver.com/?sk=ko&tk=ja&st=${enc(text)}`;

/** 응답 `[[["번역문","원문",...], ...], ...]`에서 번역문 조각을 이어 붙임. 형식이 다르면 null */
export function parseGoogleTranslate(json: unknown): string | null {
  if (!Array.isArray(json) || !Array.isArray(json[0])) return null;
  const text = (json[0] as unknown[])
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
    .join("")
    .trim();
  return text || null;
}

/**
 * 제품명 번역 보정 사전: 번역 전에 한국어 표기를 일본어로 미리 바꿔 둔다 (Google은 섞인 일본어를 그대로 유지).
 * 기계 번역이 자주 틀리는 화장품 용어와, 일본 공식 표기가 확인된 K-뷰티 브랜드만 넣는다.
 */
export const NAME_GLOSSARY: [RegExp, string][] = [
  // 용어 (예: "비타씨"가 "Vitaさん"으로 번역되는 문제)
  [/비타\s?씨/g, "ビタC"],
  [/어성초/g, "ドクダミ"],
  [/병풀/g, "ツボクサ"],
  [/진정/g, "鎮静"],
  [/수딩/g, "スージング"],
  [/마스크\s?팩/g, "シートマスク"],
  [/클렌징\s?폼/g, "洗顔フォーム"],
  [/미백/g, "美白"],
  [/모공/g, "毛穴"],
  [/각질/g, "角質"],
  // 브랜드 (일본 공식 표기)
  [/라운드\s?랩/g, "ラウンドラボ"],
  [/토리든/g, "トリデン"],
  [/닥터\s?지(?=\s|$)/g, "Dr.G"],
  [/메디힐/g, "メディヒール"],
  [/메디큐브/g, "メディキューブ"],
  [/아누아/g, "アヌア"],
  [/조선미녀/g, "朝鮮美女"],
  [/코스알엑스/g, "COSRX"],
  [/이니스프리/g, "イニスフリー"],
  [/라네즈/g, "ラネージュ"],
  [/에뛰드/g, "エチュード"],
  [/넘버즈인/g, "ナンバーズイン"],
  [/마녀공장/g, "魔女工場"],
  [/달바/g, "ダルバ"],
];

export function applyNameGlossary(text: string): string {
  return NAME_GLOSSARY.reduce((s, [re, ja]) => s.replace(re, ja), text);
}

/**
 * 제품명이 브랜드명(한국어)으로 시작하면 [브랜드, 나머지]로 나눈다.
 * 따로 번역해 "ブランド 製品名"처럼 띄어 쓰고, 브랜드가 뒤 단어와 섞여 오역되는 것을 막는다.
 */
export function splitBrand(name: string, brand: string | null | undefined): [string, string] | null {
  const b = brand?.trim();
  const n = name.trim();
  if (!b || !/[가-힣]/.test(b) || !n.startsWith(b)) return null;
  const rest = n.slice(b.length).trim();
  return rest ? [b, rest] : null;
}
