/**
 * 제안서 하단 브랜드 스토리 (설계: docs/superpowers/specs/2026-12-14-brand-story-design.md).
 * 원칙: ① 개발 계기·배경 ② 핵심 성분·차별화 ③ 타겟·일상 속 쓰임 — 항목당 한 줄, 사실만, 순수 텍스트.
 * 생성기는 사용자가 입력한 문장만 쓰고 문장을 만들거나 보태지 않는다.
 */

/** 한 줄 최대 글자 수 */
export const STORY_MAX = { ko: 60, ja: 80 } as const;

export const STORY_ITEMS = [
  {
    key: "storyOrigin",
    label: "① 개발 계기·배경",
    placeholder: "예: 민감 피부인 창업자가 직접 쓰려고 만든 진정 크림",
  },
  {
    key: "storyPoint",
    label: "② 핵심 성분·차별화 포인트",
    placeholder: "예: 병풀 추출물 중심의 무향·저자극 처방",
  },
  {
    key: "storyUsage",
    label: "③ 타겟·일상 속 쓰임",
    placeholder: "예: 마스크로 예민해진 피부의 아침저녁 마무리 단계",
  },
] as const;

export type StoryKey = (typeof STORY_ITEMS)[number]["key"];
type StoryValue = string | null | undefined;
export type BrandStory = Partial<Record<StoryKey | `${StoryKey}Ja`, StoryValue>>;

/** 장식 기호(이모지 포함). 일반 문장부호·괄호·가운뎃점·%는 남긴다 */
const DECORATION = /[\p{Extended_Pictographic}️★☆♥♡❤♪♫◆◇■□▲△▼▽▶▷►◀◁●○◎✓✔✕✖※♣♠♦♧♤♢]/gu;
const LEADING_BULLET = /^[\s\-–—・•·*‐]+/;

/** 제안서에 넣을 한 줄로 정리: 줄바꿈·장식 기호·느낌표 제거, 반복 ?·~ 축약, 앞 불릿 제거 */
export function cleanStoryLine(text: StoryValue): string {
  if (!text) return "";
  return text
    .replace(/[\r\n\t]+/g, " ")
    .replace(DECORATION, "")
    .replace(/[!！]/g, "")
    .replace(/([?？])[?？]+/g, "$1")
    .replace(/([~〜～])[~〜～]+/g, "$1")
    .replace(LEADING_BULLET, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * 제안서 줄 목록(①②③ 순, 빈 항목 제외).
 * ja: 일본어 칸 → 없으면 한국어 칸(한글 경고로 번역 유도), ko: 한국어 칸 → 없으면 일본어 칸 — 두 초안의 줄 수가 같다.
 */
export function storyLines(story: BrandStory, lang: "ja" | "ko"): string[] {
  return STORY_ITEMS.map(({ key }) => {
    const ko = cleanStoryLine(story[key]);
    const ja = cleanStoryLine(story[`${key}Ja`]);
    return lang === "ja" ? ja || ko : ko || ja;
  }).filter(Boolean);
}

/** 검증 자료 없이 쓰기 쉬운 표현 (입력 화면 주의 문구용, 저장은 막지 않음) */
const CLAIM_PATTERNS: RegExp[] = [
  /수상|受賞/,
  /임상|臨床/,
  /특허|特許/,
  /\d+\s?위|\d+位|No\.?\s?1/i,
  /[%％]/,
  /인증|認証/,
  /최초|(?<=世界|業界|日本|国内)初/,
  /유일|唯一/,
];

/** 문장에서 찾은 과장·미검증 위험 표현 (찾은 순서가 아니라 위 목록 순) */
export function storyClaimWarnings(text: StoryValue): string[] {
  if (!text) return [];
  const found = CLAIM_PATTERNS.map((re) => text.match(re)?.[0]).filter((m): m is string => !!m);
  return [...new Set(found)];
}
