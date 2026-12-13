/**
 * 주 타겟: 연령대(선택 칩) + 성별(별도 선택).
 * 연령대는 기존과 같은 문자열("20〜30代")로 저장해 제안서·스코어링·URL 추출과 호환한다.
 */

export const AGE_BANDS = [10, 20, 30, 40, 50, 60] as const;
export type AgeBand = (typeof AGE_BANDS)[number];
const LAST = AGE_BANDS[AGE_BANDS.length - 1];

export const ageBandLabel = (a: AgeBand) => (a === LAST ? `${a}대 이상` : `${a}대`);

export const TARGET_GENDERS = ["FEMALE", "MALE", "UNISEX"] as const;
export type TargetGender = (typeof TARGET_GENDERS)[number];

export const GENDER_LABEL: Record<TargetGender, { ko: string; ja: string }> = {
  FEMALE: { ko: "여성", ja: "女性" },
  MALE: { ko: "남성", ja: "男性" },
  UNISEX: { ko: "남녀 공용", ja: "男女" },
};

/** 선택한 연령대 → 저장 문자열. 연속이면 범위("20〜30代"), 끊기면 나열("20代・40代"), 60대는 "以上" */
export function formatTargetAge(selected: readonly number[]): string {
  const ages = [...new Set(selected)].filter((a): a is AgeBand => (AGE_BANDS as readonly number[]).includes(a)).sort((a, b) => a - b);
  if (ages.length === 0) return "";
  const runs: AgeBand[][] = [];
  for (const a of ages) {
    const run = runs[runs.length - 1];
    if (run && a - run[run.length - 1] === 10) run.push(a);
    else runs.push([a]);
  }
  return runs
    .map((r) => {
      const [first, last] = [r[0], r[r.length - 1]];
      if (last === LAST) return `${first}代以上`;
      return first === last ? `${first}代` : `${first}〜${last}代`;
    })
    .join("・");
}

/**
 * 저장 문자열 → 선택 연령대. 해석할 수 없는 예전 자유 입력이면 null (그대로 보존하고 다시 고르게 함).
 * "20〜30代" "20代・40代" "50代以上" "20~30대" 등.
 */
export function parseTargetAge(value: string | null | undefined): AgeBand[] | null {
  const v = (value ?? "").trim();
  if (!v) return [];
  const out = new Set<AgeBand>();
  for (const part of v.split(/[・,、/]\s*/)) {
    const m = part.trim().match(/^([1-6]0)(?:\s*(?:代|대))?(?:\s*[〜~～\-–]\s*([1-6]0))?\s*(?:代|대)\s*(以上|이상)?$/);
    if (!m) return null;
    const from = Number(m[1]);
    const to = m[3] ? LAST : m[2] ? Number(m[2]) : from;
    if (to < from) return null;
    for (const a of AGE_BANDS) if (a >= from && a <= to) out.add(a);
  }
  return [...out].sort((a, b) => a - b);
}

/** 제안서용 타겟 표기. 연령·성별 모두 없으면 "" */
export function targetLabel(age: string | null | undefined, gender: TargetGender | null | undefined, lang: "ja" | "ko"): string {
  const a = (age ?? "").trim();
  if (lang === "ja") {
    if (!gender) return a;
    const g = GENDER_LABEL[gender].ja;
    if (!a) return g;
    return gender === "UNISEX" ? `${a}の男女` : `${a}${g}`;
  }
  const ko = a.replace(/〜/g, "~").replace(/代以上/g, "대 이상").replace(/代/g, "대").replace(/・/g, ", ");
  return [ko, gender && GENDER_LABEL[gender].ko].filter(Boolean).join(" ");
}
