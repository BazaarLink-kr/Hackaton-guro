"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import { createAssessment } from "@/app/assessments/actions";
import { ScoreCard } from "@/components/score-card";
import { scoreAssessment } from "@/lib/domain/scoring";
import { newRow, type FormState, type KeywordRow } from "@/lib/form-state";
import {
  CATEGORY_OPTIONS,
  KEYWORD_TYPES,
  KEYWORD_TYPE_LABEL,
  assessmentSchema,
  type AssessmentFormInput,
} from "@/lib/domain/types";

/** "1,234" → 1234, 빈 값 → null, 숫자 아님 → NaN (zod가 오류로 잡음) */
const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(/[,\s]/g, "")));

function toRaw(f: FormState): AssessmentFormInput {
  return {
    productId: f.productId,
    product: f.product,
    korea: {
      ...f.korea,
      oliveYoungRank: num(f.korea.oliveYoungRank),
      reviewCount: num(f.korea.reviewCount),
      rating: num(f.korea.rating),
      monthlySales: num(f.korea.monthlySales),
    },
    keywords: f.keywords.map((r) => ({
      keyword: r.keyword,
      type: r.type,
      monthlyVolume: num(r.monthlyVolume),
      yoyChangePct: num(r.yoyChangePct),
      source: r.source,
      checkedAt: r.checkedAt,
    })),
    japan: f.japan,
    sender: f.sender,
  };
}

// ───────── 컴포넌트 ─────────

export function AssessmentForm({ initial }: { initial: FormState }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const parsed = useMemo(() => assessmentSchema.safeParse(toRaw(form)), [form]);
  const preview = useMemo(() => (parsed.success ? scoreAssessment(parsed.data) : null), [parsed]);

  const set =
    <S extends "product" | "korea" | "japan" | "sender">(section: S) =>
    (key: keyof FormState[S]) =>
    (value: string) =>
      setForm((f) => ({ ...f, [section]: { ...f[section], [key]: value } }));
  const setProduct = set("product");
  const setKorea = set("korea");
  const setJapan = set("japan");
  const setSender = set("sender");

  const setRow = (rowId: string, key: keyof KeywordRow, value: string) =>
    setForm((f) => ({
      ...f,
      keywords: f.keywords.map((r) => (r.rowId === rowId ? { ...r, [key]: value } : r)),
    }));

  function submit() {
    setErrors([]);
    startTransition(async () => {
      const res = await createAssessment(toRaw(form));
      // 성공 시 서버에서 redirect → 여기로 돌아오지 않음
      if (res && !res.ok) setErrors(res.errors);
    });
  }

  return (
    <form
      className="grid gap-6 lg:grid-cols-[1fr_320px]"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="flex flex-col gap-6">
        {form.productId && (
          <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-800 dark:bg-sky-950 dark:text-sky-200">
            기존 제품을 재평가합니다. 이전 입력값이 채워져 있으며, 저장 시 새 평가 이력이 추가됩니다.
          </p>
        )}

        <Section title="1. 제품 정보" desc="* 필수">
          <Grid>
            <Field label="제품명 *" value={form.product.name} onChange={setProduct("name")} />
            <Field label="일본어 제품명" value={form.product.nameJa} onChange={setProduct("nameJa")} hint="일본어 제안서에 사용" />
            <Field label="브랜드" value={form.product.brand} onChange={setProduct("brand")} />
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">카테고리 *</span>
              <select
                className={inputCls}
                value={form.product.category}
                onChange={(e) => setProduct("category")(e.target.value)}
              >
                <option value="">선택</option>
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.ko} value={c.ko}>
                    {c.ko} ({c.ja})
                  </option>
                ))}
              </select>
            </label>
          </Grid>
          <Grid>
            <Area label="핵심 기능 *" value={form.product.keyFunctions} onChange={setProduct("keyFunctions")} hint="일본어 제안서에 그대로 들어가므로 일본어 입력 권장" />
            <Area label="주요 성분 *" value={form.product.keyIngredients} onChange={setProduct("keyIngredients")} hint="예: CICA(ツボクサエキス)、ヒアルロン酸" />
            <Field label="주 타겟 연령대" value={form.product.targetAge} onChange={setProduct("targetAge")} hint="예: 20〜30代女性" />
            <Field label="타겟 니즈" value={form.product.targetNeeds} onChange={setProduct("targetNeeds")} hint="예: 肌荒れ・ゆらぎ肌ケア" />
          </Grid>
        </Section>

        <Section title="2. 한국 내 실적" desc="실제 보유 수치만 입력하세요. 비워 두면 '보완 필요'로 표시됩니다.">
          <Grid cols={3}>
            <Field label="올리브영 랭킹 (위)" value={form.korea.oliveYoungRank} onChange={setKorea("oliveYoungRank")} numeric />
            <Field label="랭킹 기준 카테고리" value={form.korea.rankCategory} onChange={setKorea("rankCategory")} hint="예: 스킨케어 > 에센스" />
            <Field label="리뷰 수" value={form.korea.reviewCount} onChange={setKorea("reviewCount")} numeric />
            <Field label="평점 (0~5)" value={form.korea.rating} onChange={setKorea("rating")} numeric />
            <Field label="월 판매량 (개)" value={form.korea.monthlySales} onChange={setKorea("monthlySales")} numeric />
          </Grid>
          <Area label="주요 판매 이력" value={form.korea.salesHistoryNote} onChange={setKorea("salesHistoryNote")} hint="예: 2025 올리브영 어워즈 수상, 누적 판매 50만 개 (일본어 제안서에 그대로 들어감)" />
        </Section>

        <Section
          title="3. 일본 검색 수요 (키워드별)"
          desc="제품명·성분·기능 기준으로 별도 집계한 월간 검색량을 키워드별로 입력하면 자동 합산됩니다."
        >
          <div className="flex flex-col gap-2">
            <div className="hidden grid-cols-[110px_1fr_110px_90px_1fr_130px_32px] gap-2 text-xs text-zinc-500 md:grid">
              <span>유형</span>
              <span>키워드 (일본어)</span>
              <span>월 검색량</span>
              <span>전년비 %</span>
              <span>출처</span>
              <span>조회일</span>
              <span />
            </div>
            {form.keywords.map((r) => (
              <div key={r.rowId} className="grid grid-cols-2 gap-2 md:grid-cols-[110px_1fr_110px_90px_1fr_130px_32px]">
                <select className={inputCls} value={r.type} onChange={(e) => setRow(r.rowId, "type", e.target.value)}>
                  {KEYWORD_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {KEYWORD_TYPE_LABEL[t].ko}
                    </option>
                  ))}
                </select>
                <input className={inputCls} placeholder="例: シカ 美容液" value={r.keyword} onChange={(e) => setRow(r.rowId, "keyword", e.target.value)} />
                <input className={inputCls} inputMode="numeric" placeholder="12,000" value={r.monthlyVolume} onChange={(e) => setRow(r.rowId, "monthlyVolume", e.target.value)} />
                <input className={inputCls} inputMode="decimal" placeholder="+35" value={r.yoyChangePct} onChange={(e) => setRow(r.rowId, "yoyChangePct", e.target.value)} />
                <input className={inputCls} placeholder="Google Keyword Planner" value={r.source} onChange={(e) => setRow(r.rowId, "source", e.target.value)} />
                <input className={inputCls} type="date" value={r.checkedAt} onChange={(e) => setRow(r.rowId, "checkedAt", e.target.value)} />
                <button
                  type="button"
                  aria-label="행 삭제"
                  className="rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-red-600 dark:hover:bg-zinc-800"
                  onClick={() => setForm((f) => ({ ...f, keywords: f.keywords.filter((x) => x.rowId !== r.rowId) }))}
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              className="self-start rounded-md border border-dashed border-zinc-300 px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              onClick={() => setForm((f) => ({ ...f, keywords: [...f.keywords, newRow()] }))}
            >
              + 키워드 추가
            </button>
          </div>
        </Section>

        <Section title="4. 일본 내 화제성 · 바이어 취급 메리트">
          <Area label="일본 내 화제성·타겟 연결 메모" value={form.japan.trendNote} onChange={setJapan("trendNote")} hint="예: @cosme 美容液ランキングで韓国CICA製品が上位 (일본어 권장)" />
          <Area label="바이어 취급 메리트 메모" value={form.japan.buyerMeritNote} onChange={setJapan("buyerMeritNote")} hint="예: 小ロット対応、日本語パッケージ対応可 (일본어 권장)" />
        </Section>

        <Section title="5. 발신자 정보" desc="비워 두면 일본어 제안서에 【会社名】 등 플레이스홀더로 표시됩니다.">
          <Grid cols={3}>
            <Field label="회사명" value={form.sender.company} onChange={setSender("company")} />
            <Field label="담당자명" value={form.sender.name} onChange={setSender("name")} />
            <Field label="직함" value={form.sender.title} onChange={setSender("title")} />
            <Field label="이메일" value={form.sender.email} onChange={setSender("email")} />
            <Field label="전화" value={form.sender.phone} onChange={setSender("phone")} />
            <Field label="웹사이트" value={form.sender.website} onChange={setSender("website")} />
          </Grid>
        </Section>
      </div>

      {/* 실시간 미리보기 + 제출 */}
      <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-3 text-sm font-semibold text-zinc-500">실시간 수요 스코어</h2>
          {preview ? (
            <ScoreCard score={preview} compact />
          ) : (
            <p className="text-sm text-red-600">숫자 입력값을 확인하세요 (숫자만 입력).</p>
          )}
        </div>
        {errors.length > 0 && (
          <ul className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {errors.map((e) => (
              <li key={e}>・{e}</li>
            ))}
          </ul>
        )}
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-zinc-900 px-4 py-3 font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {pending ? "생성 중..." : "스코어링 & 제안서 초안 생성"}
        </button>
      </aside>
    </form>
  );
}

// ───────── 입력 요소 ─────────

const inputCls =
  "w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-950 dark:focus:ring-zinc-800";

function Section({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <legend className="sr-only">{title}</legend>
      <div>
        <h2 className="font-semibold">{title}</h2>
        {desc && <p className="text-xs text-zinc-500">{desc}</p>}
      </div>
      {children}
    </fieldset>
  );
}

function Grid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 }) {
  return <div className={`grid gap-4 ${cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>{children}</div>;
}

function Field({
  label,
  value,
  onChange,
  hint,
  numeric,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  numeric?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        className={inputCls}
        value={value}
        inputMode={numeric ? "decimal" : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <span className="text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

function Area({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <textarea className={inputCls} rows={2} value={value} onChange={(e) => onChange(e.target.value)} />
      {hint && <span className="text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}
