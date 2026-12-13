"use client";

import { AGE_BANDS, GENDER_LABEL, TARGET_GENDERS, ageBandLabel, formatTargetAge, parseTargetAge, type AgeBand, type TargetGender } from "@/lib/domain/target";

const chip =
  "cursor-pointer select-none rounded-full border px-3 py-1 text-sm transition-colors " +
  "border-zinc-300 text-zinc-700 dark:border-zinc-700 dark:text-zinc-300 " +
  // hover는 선택 안 된 칩에만 (선택된 칩에 걸리면 흰 글씨가 밝은 배경에 묻힘)
  "peer-not-checked:hover:bg-zinc-100 dark:peer-not-checked:hover:bg-zinc-800 " +
  "peer-checked:border-zinc-900 peer-checked:bg-zinc-900 peer-checked:text-white dark:peer-checked:border-white dark:peer-checked:bg-white dark:peer-checked:text-zinc-900 " +
  "peer-focus-visible:ring-2 peer-focus-visible:ring-violet-400";

/**
 * 주 타겟 연령대(복수 선택 칩) + 성별(단일 선택). 연령대는 "20〜30代" 형식 문자열로 주고받는다.
 * 예전 자유 입력값을 해석할 수 없으면 그대로 두고 안내만 하며, 칩을 고르는 순간 새 값으로 바뀐다.
 */
export function TargetFields({
  age,
  gender,
  onAge,
  onGender,
}: {
  age: string;
  gender: "" | TargetGender;
  onAge: (v: string) => void;
  onGender: (v: "" | TargetGender) => void;
}) {
  const parsed = parseTargetAge(age);
  const selected = parsed ?? [];
  const toggle = (a: AgeBand) => onAge(formatTargetAge(selected.includes(a) ? selected.filter((x) => x !== a) : [...selected, a]));

  return (
    <>
      <fieldset className="flex flex-col gap-1.5 text-sm">
        <legend className="mb-1 font-medium">주 타겟 연령대</legend>
        <div className="flex flex-wrap gap-1.5">
          {AGE_BANDS.map((a) => (
            <label key={a} className="relative">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={selected.includes(a)}
                onChange={() => toggle(a)}
              />
              <span className={chip}>{ageBandLabel(a)}</span>
            </label>
          ))}
        </div>
        <span className="text-xs text-zinc-500">
          {parsed === null ? (
            <>
              기존 입력 「{age}」 — 연령대를 다시 고르면 바뀝니다. 성별은 따로 고르세요.
            </>
          ) : age ? (
            <>제안서 표기: {age}</>
          ) : (
            "여러 개 고르면 범위로 표기됩니다 (예: 20대+30대 → 20〜30代)"
          )}
        </span>
      </fieldset>

      <fieldset className="flex flex-col gap-1.5 text-sm">
        <legend className="mb-1 font-medium">주 타겟 성별</legend>
        <div className="flex flex-wrap gap-1.5">
          {(["", ...TARGET_GENDERS] as const).map((g) => (
            <label key={g || "none"} className="relative">
              <input
                type="radio"
                name="targetGender"
                className="peer sr-only"
                checked={gender === g}
                onChange={() => onGender(g)}
              />
              <span className={chip}>{g ? GENDER_LABEL[g].ko : "선택 안 함"}</span>
            </label>
          ))}
        </div>
        <span className="text-xs text-zinc-500">제안서에는 연령대와 함께 표기됩니다 (예: 20〜30代女性)</span>
      </fieldset>
    </>
  );
}
