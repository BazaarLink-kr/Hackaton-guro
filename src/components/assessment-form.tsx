"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import { createAssessment } from "@/app/assessments/actions";

/** 신규 제안 / 바이어 대상 제안으로 진입한 경우 */
export type FormLink = {
  buyerId: string;
  buyerName: string;
  parentOutreachId: string | null;
  parentSubject: string | null;
};
import { ScoreCard } from "@/components/score-card";
import { scoreAssessment } from "@/lib/domain/scoring";
import { KeywordRows } from "@/components/keyword-rows";
import { ProductUrlImport } from "@/components/product-url-import";
import { NameJaField } from "@/components/name-ja-field";
import { TargetFields } from "@/components/target-fields";
import { inputCls } from "@/components/input-styles";
import { effectiveKeywordType, todayLocal, type FormState } from "@/lib/form-state";
import {
  CATEGORY_OPTIONS,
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
      type: effectiveKeywordType(r, f.product).type,
      monthlyVolume: num(r.monthlyVolume),
      yoyChangePct: num(r.yoyChangePct),
      source: r.source,
      // 조회일 칸은 없앴음: 검색량을 새로 입력·수정한 행은 오늘 날짜로 기록 (불러온 값·Yahoo 조회값은 유지)
      checkedAt: r.checkedAt || (r.monthlyVolume.trim() ? todayLocal() : ""),
      yahooWebHits: num(r.yahooWebHits),
      yahooShoppingHits: num(r.yahooShoppingHits),
      yahooCheckedAt: r.yahooCheckedAt,
      appealFlag: r.appealFlag,
    })),
    japan: f.japan,
    sender: f.sender,
  };
}

// ───────── 컴포넌트 ─────────

export function AssessmentForm({ initial, link = null }: { initial: FormState; link?: FormLink | null }) {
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

  function submit() {
    setErrors([]);
    startTransition(async () => {
      const res = await createAssessment(
        toRaw(form),
        link ? { buyerId: link.buyerId, parentOutreachId: link.parentOutreachId } : {},
      );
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
        {link && (
          <div className="rounded-lg border border-violet-200 bg-violet-50 p-3 text-sm text-violet-900 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-200">
            <p className="font-medium">
              {link.parentOutreachId ? "신규 제안" : "바이어 대상 제안"} — 대상 바이어: {link.buyerName}
            </p>
            {link.parentSubject && <p className="text-xs">원 제안: {link.parentSubject}</p>}
            <p className="mt-1 text-xs">
              저장하면 이 바이어 대상 제안 기록(초안 준비)이 함께 생성됩니다.
              {link.parentOutreachId && " 원 제안의 신규 제안 상태는 '완료'로 바뀝니다."} 바이어 관점에 맞게 메모·메리트를
              조정하세요.
            </p>
          </div>
        )}
        {form.productId && (
          <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-800 dark:bg-sky-950 dark:text-sky-200">
            기존 제품 데이터를 불러왔습니다. 이전 입력값이 채워져 있으며, 저장 시 새 평가·초안 이력이 추가됩니다.
          </p>
        )}

        <Section title="1. 제품 정보" desc="* 필수">
          <ProductUrlImport onApply={(values) => setForm((f) => ({ ...f, product: { ...f.product, ...values } }))} />
          <Grid>
            <Field label="제품명 *" value={form.product.name} onChange={setProduct("name")} />
            <NameJaField source={form.product.name} brand={form.product.brand} value={form.product.nameJa} onChange={setProduct("nameJa")} />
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
                  <option key={c.value} value={c.value}>
                    {c.ko} ({c.ja})
                  </option>
                ))}
              </select>
            </label>
          </Grid>
          <Grid>
            <Area label="핵심 기능 *" value={form.product.keyFunctions} onChange={setProduct("keyFunctions")} hint="일본어 제안서에 그대로 들어가므로 일본어 입력 권장" />
            <Area label="주요 성분 *" value={form.product.keyIngredients} onChange={setProduct("keyIngredients")} hint="예: CICA(ツボクサエキス)、ヒアルロン酸" />
            <TargetFields
              age={form.product.targetAge}
              gender={form.product.targetGender}
              onAge={setProduct("targetAge")}
              onGender={setProduct("targetGender")}
            />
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
          desc="제품명·성분·기능 기준으로 별도 집계한 월간 검색량을 키워드별로 입력하면 자동 합산됩니다. 제안서에는 핵심 키워드 최대 3개만 노출됩니다."
        >
          <KeywordRows rows={form.keywords} product={form.product} onChange={(keywords) => setForm((f) => ({ ...f, keywords }))} />
        </Section>

        <Section title="4. 일본 내 화제성 · 취급 메리트 · 수요 뉴스">
          <Area label="일본 내 화제성·타겟 연결 메모" value={form.japan.trendNote} onChange={setJapan("trendNote")} hint="예: @cosme 美容液ランキングで韓国CICA製品が上位 (일본어 권장)" />
          <Area label="바이어 취급 메리트 메모" value={form.japan.buyerMeritNote} onChange={setJapan("buyerMeritNote")} hint="예: 小ロット対応、日本語パッケージ対応可 (일본어 권장)" />
          <div className="flex flex-col gap-3 rounded-lg border border-dashed border-zinc-300 p-3 dark:border-zinc-700">
            <p className="text-xs text-zinc-500">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">수요 발생 뉴스 한 줄 (선택)</span> — 한국
              화장품의 일본 내 수요 확대·수출 성장·유통 확대·카테고리/성분 트렌드 뉴스가 있을 때만 입력하세요. 과장 없이
              핵심 변화 1가지 + 출처·시점. 비워 두면 제안서에서 줄이 생략됩니다.
            </p>
            <Field label="뉴스 한 줄" value={form.japan.newsLine} onChange={setJapan("newsLine")} hint="예: 2025年の韓国化粧品の対日輸出額が過去最高を更新 (일본어 권장, 확인한 사실만)" />
            <Grid>
              <Field label="출처" value={form.japan.newsSource} onChange={setJapan("newsSource")} hint="예: 韓国食品医薬品安全処" />
              <Field label="시점" value={form.japan.newsDate} onChange={setJapan("newsDate")} hint="예: 2026年1月" />
            </Grid>
          </div>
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
        <div className="rounded-2xl border border-zinc-200 bg-panel p-5 dark:border-zinc-800 dark:bg-zinc-900">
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


function Section({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-panel p-5 dark:border-zinc-800 dark:bg-zinc-900">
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
