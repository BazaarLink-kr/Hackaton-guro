"use client";

import { useMemo, useState, useTransition } from "react";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";
import { createAssessment, type MarketFormInput } from "@/app/(app)/assessments/actions";
import { ScoreCard } from "@/components/score-card";
import { KeywordRows } from "@/components/keyword-rows";
import { Area, ErrorList, Field, Grid, Section, primaryBtnCls } from "@/components/form-parts";
import { scoreAssessment } from "@/lib/domain/scoring";
import { effectiveKeywordType, todayLocal, type FormState } from "@/lib/form-state";
import { assessmentSchema } from "@/lib/domain/types";

/** "1,234" → 1234, 빈 값 → null, 숫자 아님 → NaN (zod가 오류로 잡음) */
const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(/[,\s]/g, "")));

type MarketState = Pick<FormState, "korea" | "keywords" | "japan">;
type ProductState = FormState["product"];

function toRaw(f: MarketState, product: ProductState): MarketFormInput {
  return {
    korea: {
      ...f.korea,
      oliveYoungRank: num(f.korea.oliveYoungRank),
      reviewCount: num(f.korea.reviewCount),
      rating: num(f.korea.rating),
      monthlySales: num(f.korea.monthlySales),
    },
    keywords: f.keywords.map((r) => ({
      keyword: r.keyword,
      type: effectiveKeywordType(r, product).type,
      monthlyVolume: num(r.monthlyVolume),
      yoyChangePct: num(r.yoyChangePct),
      source: r.source,
      // 조회일 칸은 없앴음: 조회수를 새로 입력·수정한 행은 오늘 날짜로 기록 (불러온 값·Yahoo 조회값은 유지)
      checkedAt: r.checkedAt || (r.monthlyVolume.trim() ? todayLocal() : ""),
      yahooWebHits: num(r.yahooWebHits),
      yahooShoppingHits: num(r.yahooShoppingHits),
      yahooCheckedAt: r.yahooCheckedAt,
      appealFlag: r.appealFlag,
    })),
    japan: f.japan,
  };
}

// ───────── 컴포넌트 ─────────

/** 1단계 ② 시장성 검증 — 제품은 등록된 정보를 그대로 쓰고, 실적·검색 수요·화제성만 입력 */
export function MarketForm({
  productId,
  product,
  initial,
  hasPrevious,
}: {
  productId: string;
  product: ProductState;
  initial: MarketState;
  hasPrevious: boolean;
}) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();

  // 점수 미리보기: 등록된 제품 정보 + 입력값 (발신자는 점수와 무관)
  const parsed = useMemo(
    () => assessmentSchema.safeParse({ productId, product, ...toRaw(form, product), sender: {} }),
    [form, product, productId],
  );
  const preview = useMemo(() => (parsed.success ? scoreAssessment(parsed.data) : null), [parsed]);

  const set =
    <S extends "korea" | "japan">(section: S) =>
    (key: keyof FormState[S]) =>
    (value: string) =>
      setForm((f) => ({ ...f, [section]: { ...f[section], [key]: value } }));
  const setKorea = set("korea");
  const setJapan = set("japan");

  function submit() {
    setErrors([]);
    startTransition(async () => {
      const res = await createAssessment(productId, toRaw(form, product));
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
        {hasPrevious && (
          <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-800 dark:bg-sky-950 dark:text-sky-200">
            직전 평가의 입력값을 불러왔습니다. 저장하면 새 평가 차수와 제안서 초안이 추가되고, 이전 평가는 이력으로 남습니다.
          </p>
        )}

        <Section title="1. 한국 내 실적" desc="실제 보유 수치만 입력하세요. 비워 두면 '보완 필요'로 표시됩니다.">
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
          title="2. 일본 검색 수요 (키워드별)"
          desc="제품명·성분·기능 기준으로 별도 집계한 조회수를 키워드별로 입력하면 자동 합산됩니다. 제안서에는 핵심 키워드 최대 3개만 노출됩니다."
        >
          <KeywordRows rows={form.keywords} product={product} onChange={(keywords) => setForm((f) => ({ ...f, keywords }))} />
        </Section>

        <Section title="3. 일본 내 화제성 · 취급 메리트 · 수요 뉴스">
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
        <ErrorList errors={errors} />
        <button type="submit" disabled={pending || readOnly} title={readOnly ? READ_ONLY_TITLE : undefined} className={primaryBtnCls}>
          {pending ? "저장 중..." : "시장성 검증 저장"}
        </button>
        <ReadOnlyHint />
        <p className="text-xs text-zinc-500">저장하면 점수와 한/일 제안서 초안이 만들어집니다. 발신자·대상 바이어는 다음 단계(제안)에서 정합니다.</p>
      </aside>
    </form>
  );
}
