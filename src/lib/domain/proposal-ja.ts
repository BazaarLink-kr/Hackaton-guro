import {
  KEYWORD_TYPE_LABEL,
  categoryJa,
  categoryKo,
  toCategory,
  type AssessmentInput,
  type Category,
  type KeywordInput,
  type KeywordType,
} from "./types";
import { aggregateKeywords, selectAppealKeywords } from "./keywords";
import { isYahooSource } from "./yahoo-counts";
import { targetLabel } from "./target";
import { storyLines } from "./brand-story";
import { certLabels, envLabels } from "./catalog";

export type ProposalText = { subject: string; body: string };

const pct = (v: number) => `${v > 0 ? "+" : ""}${v}%`;

/** null/false 줄을 제거하고, 연속된 빈 줄을 1개로 정리 */
export function joinLines(lines: (string | null | false | undefined)[]): string {
  return lines
    .filter((l): l is string => typeof l === "string")
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** 내용이 있는 항목만 남긴 섹션. 항목이 없으면 섹션 전체 생략 */
export function section(title: string, items: (string | null | false | undefined)[]): string | null {
  const rows = items.filter((l): l is string => typeof l === "string" && l.length > 0);
  return rows.length ? [title, ...rows, ""].join("\n") : null;
}

type Lang = "ja" | "ko";

/** 첫 줄 도입 헤드라인: 일본 내 한국 화장품 수요 흐름 (고정) */
export const HEADLINE = {
  ja: "日本国内で韓国コスメの需要が高まっています。",
  ko: "일본 내 한국 화장품 수요가 높아지고 있습니다.",
} as const;

/**
 * 카테고리별 매대·타겟 접점 문장. 검증되지 않은 사실을 단정하지 않도록
 * "어느 매대·고객에게 제안하는지"만 말한다.
 */
export const CATEGORY_HOOK: Record<Category, { ja: string; ko: string }> = {
  skincare: {
    ja: "スキンケア売場で、成分や機能を重視するお客様向けの商材としてご提案いたします。",
    ko: "스킨케어 매대에서 성분과 기능을 중시하는 고객을 위한 상품으로 제안드립니다.",
  },
  cleansing: {
    ja: "クレンジング・洗顔売場で、日常使いのリピート商材としてご提案いたします。",
    ko: "클렌징·세안 매대에서 데일리 재구매 상품으로 제안드립니다.",
  },
  derma_functional: {
    ja: "敏感肌・肌悩みケアの売場で、機能性を求めるお客様向けにご提案いたします。",
    ko: "민감 피부·피부 고민 케어 매대에서 기능성을 찾는 고객을 위해 제안드립니다.",
  },
  mask_special: {
    ja: "シートマスク・スペシャルケア売場で、手に取りやすい集客商材としてご提案いたします。",
    ko: "시트 마스크·스페셜 케어 매대에서 부담 없이 고를 수 있는 집객 상품으로 제안드립니다.",
  },
  makeup: {
    ja: "メイクアップ売場で、韓国トレンドに関心の高いお客様向けにご提案いたします。",
    ko: "메이크업 매대에서 한국 트렌드에 관심이 높은 고객을 위해 제안드립니다.",
  },
  other: {
    ja: "韓国コスメコーナーの品揃え拡充としてご提案いたします。",
    ko: "한국 화장품 코너의 구색 확대 상품으로 제안드립니다.",
  },
};

/**
 * 일본 바이어 발송용 제안서(ja)와 그 한국어 번역(ko)을 같은 로직으로 생성.
 * 본문 순서 (spec 업데이트안 §4):
 *   1) 첫 줄 헤드라인 + 카테고리 분기 문장  2) 제품·타겟 개요  3) 한국 내 검증 실적
 *   4) 일본 내 핵심 키워드 검색 수요(최대 3개, 출처·조회일)  5) 뉴스 한 줄 + 화제성 + 취급 메리트
 *   6) 브랜드 스토리(입력 시, 최대 3줄)  7) 상세 검토 유도 CTA
 * - 미입력 수치는 해당 줄을 생략하고(지어내지 않음), 발신자 미입력은 【】 플레이스홀더로 표시.
 * - ko는 ja와 줄 구성이 1:1로 같다. 사용자가 직접 입력한 문구(성분·기능·메모)는 원문 그대로 둔다.
 * - Yahoo 검색 결과 수는 "월간 검색수"가 아니므로 바이어에게는 검색 결과 건수로 표기한다.
 * - 스팸 회피: 순수 텍스트, ■・ 기호만 사용 (★ 등 장식 기호 없음).
 */
export type ProposalOptions = {
  /** 바이어용 제품 시트 주소 (이미지·성분표). 있으면 CTA 앞에 한 줄 */
  sheetUrl?: string | null;
};

export function buildProposal(input: AssessmentInput, lang: Lang, opts: ProposalOptions = {}): ProposalText {
  const t = (ja: string, ko: string) => (lang === "ja" ? ja : ko);
  const nf = new Intl.NumberFormat(lang === "ja" ? "ja-JP" : "ko-KR");
  const { product: p, korea: k, japan, sender: s } = input;
  // 주 타겟: 연령대 + 성별 (둘 다 비면 해당 줄 생략)
  const target = { ja: targetLabel(p.targetAge, p.targetGender, "ja"), ko: targetLabel(p.targetAge, p.targetGender, "ko") };
  const productName = p.nameJa || p.name;
  // 번역본에는 한국어 제품명을 괄호로 병기해 검토를 돕는다
  const productLabel = lang === "ko" && p.nameJa && p.nameJa !== p.name ? `${productName}(${p.name})` : productName;
  const category = t(categoryJa(p.category), categoryKo(p.category));
  const hook = CATEGORY_HOOK[toCategory(p.category)];
  const typeLabel = (type: KeywordType) => KEYWORD_TYPE_LABEL[type][lang];
  const ph = (ja: string, ko: string) => t(`【${ja}】`, `【${ko}】`);

  const hasKoreaData =
    k.oliveYoungRank !== null || k.reviewCount !== null || k.rating !== null || k.monthlySales !== null;

  // 전체 합산(시장 규모)은 등록된 전체 키워드, 상세 줄은 선별된 핵심 키워드(최대 3개)만
  const withVol = input.keywords.filter((r) => r.monthlyVolume !== null);
  const allMonthly = withVol.filter((r) => !isYahooSource(r.source));
  const allYahoo = withVol.filter((r) => isYahooSource(r.source));
  const appeal = selectAppealKeywords(input.keywords).rows;
  const yoy = (v: number | null) => (v !== null ? t(`（前年比 ${pct(v)}）`, ` (전년 대비 ${pct(v)})`) : "");
  const appealLine = (r: KeywordInput) =>
    (isYahooSource(r.source)
      ? t(
          `・${r.keyword}（${typeLabel(r.type)}）：Yahoo! JAPAN検索結果 約${nf.format(r.monthlyVolume!)}件`,
          `・${r.keyword} (${typeLabel(r.type)}): Yahoo! JAPAN 검색 결과 약 ${nf.format(r.monthlyVolume!)}건`,
        )
      : t(
          `・${r.keyword}（${typeLabel(r.type)}）：月間 約${nf.format(r.monthlyVolume!)}回`,
          `・${r.keyword} (${typeLabel(r.type)}): 월 약 ${nf.format(r.monthlyVolume!)}회`,
        )) + yoy(r.yoyChangePct);

  // 출처·조회일은 노출된 핵심 키워드 기준으로 병기
  const kw = aggregateKeywords(appeal);
  const sourceName = (src: string) => (isYahooSource(src) ? t("Yahoo! JAPAN検索", "Yahoo! JAPAN 검색") : src);
  const sourceLine =
    appeal.length && (kw.sources.length || kw.latestCheckedAt)
      ? t("　※出典：", "　※출처: ") +
        (kw.sources.map(sourceName).join(t("、", ", ")) || t("自社調べ", "자체 조사")) +
        (kw.latestCheckedAt ? t(`（${kw.latestCheckedAt}時点）`, ` (${kw.latestCheckedAt} 기준)`) : "")
      : null;

  // 뉴스 한 줄: 핵심 수요 변화 1가지 + 출처/시점 (입력했을 때만)
  const newsMeta = [japan.newsSource, japan.newsDate].filter(Boolean).join(t("、", ", "));
  const newsLine = japan.newsLine && `・${japan.newsLine}` + (newsMeta ? t(`（${newsMeta}）`, ` (${newsMeta})`) : "");

  // 메리트: 입력 메모 + 실제 입력된 근거가 있을 때만 일반 효과 문구 추가
  const merits = [
    japan.buyerMeritNote,
    hasKoreaData &&
      t("韓国市場で需要が検証された製品による、ラインナップの強化", "한국 시장에서 수요가 검증된 제품으로 라인업 강화"),
    withVol.length > 0 &&
      t("日本国内で検索需要が確認されている成分・機能による集客", "일본 내 검색 수요가 확인된 성분·기능을 통한 집객"),
    target.ja && t(`${target.ja}を中心とした新規顧客の取り込み`, `${target.ko} 중심의 신규 고객 유입`),
  ].filter((m): m is string => !!m);

  // 카탈로그 항목 (입력한 것만)
  const sep = t("：", ": ");
  const ingredientLines = p.ingredients.length
    ? [
        t("・主要成分：", "・주요 성분:"),
        ...p.ingredients.map((r) => `　${r.name}${r.amount ? ` ${r.amount}` : ""}${r.effect ? `${sep}${r.effect}` : ""}`),
      ]
    : [t(`・主要成分：${p.keyIngredients}`, `・주요 성분: ${p.keyIngredients}`)];
  const envs = envLabels(p.environments, lang);
  const certs = certLabels(p.certifications, lang);
  const testLines = p.tests.map(
    (r) => `・${r.item}${r.result ? `${sep}${r.result}` : ""}${r.ref ? t(`（${r.ref}）`, ` (${r.ref})`) : ""}`,
  );

  const body = joinLines([
    t("ご担当者様", "담당자님께"),
    "",
    t(HEADLINE.ja, HEADLINE.ko),
    t(hook.ja, hook.ko),
    "",
    t("突然のご連絡失礼いたします。", "갑작스러운 연락 실례합니다."),
    t(
      `${s.company || "【会社名】"}の${s.name || "【担当者名】"}と申します。`,
      `${s.company || ph("", "회사명")}의 ${s.name || ph("", "담당자명")}라고 합니다.`,
    ),
    t(
      `韓国で販売実績のある${category}「${productName}」を、日本市場での需要データとあわせてご紹介いたします。`,
      `한국에서 판매 실적이 있는 ${category} 「${productLabel}」을(를) 일본 시장 수요 데이터와 함께 소개해 드립니다.`,
    ),
    "",
    section(t("■ 製品・ターゲット概要", "■ 제품·타겟 개요"), [
      t(`・製品名：${productName}`, `・제품명: ${productLabel}`) +
        (p.brand ? t(`（${p.brand}）`, ` (${p.brand})`) : ""),
      p.volume && t(`・容量：${p.volume}`, `・용량: ${p.volume}`),
      p.positioning && t(`・特長：${p.positioning}`, `・특징: ${p.positioning}`),
      t(`・カテゴリ：${category}`, `・카테고리: ${category}`),
      t(`・主な機能：${p.keyFunctions}`, `・주요 기능: ${p.keyFunctions}`),
      ...ingredientLines,
      target.ja && t(`・ターゲット：${target.ja}`, `・타겟: ${target.ko}`),
      p.targetNeeds && t(`・ニーズ：${p.targetNeeds}`, `・니즈: ${p.targetNeeds}`),
      envs.length > 0 && t(`・使用環境：${envs.join("、")}`, `・사용 환경: ${envs.join(", ")}`),
    ]),
    section(t("■ 試験・認証", "■ 시험·인증"), [
      ...testLines,
      certs.length > 0 && t(`・認証：${certs.join("、")}`, `・인증: ${certs.join(", ")}`),
    ]),
    section(t("■ 韓国での販売実績", "■ 한국 내 판매 실적"), [
      k.oliveYoungRank !== null &&
        t(
          `・オリーブヤング ランキング：${k.rankCategory ? `${k.rankCategory}部門 ` : ""}${k.oliveYoungRank}位`,
          `・올리브영 랭킹: ${k.rankCategory ? `${k.rankCategory} 부문 ` : ""}${k.oliveYoungRank}위`,
        ),
      k.reviewCount !== null &&
        t(`・レビュー数：${nf.format(k.reviewCount)}件`, `・리뷰 수: ${nf.format(k.reviewCount)}건`),
      k.rating !== null && t(`・評価：${k.rating}点（5点満点）`, `・평점: ${k.rating}점 (5점 만점)`),
      k.monthlySales !== null &&
        t(`・月間販売数：約${nf.format(k.monthlySales)}個`, `・월 판매량: 약 ${nf.format(k.monthlySales)}개`),
      k.salesHistoryNote && `・${k.salesHistoryNote}`,
    ]),
    section(
      t("■ 日本での検索需要（主要キーワード）", "■ 일본 내 검색 수요 (핵심 키워드)"),
      appeal.length > 0
        ? [
            ...appeal.map(appealLine),
            allMonthly.length > 1 &&
              t(
                `・関連キーワード${allMonthly.length}件の月間検索数：合計 約${nf.format(sum(allMonthly))}回`,
                `・관련 키워드 ${allMonthly.length}개 월간 검색 수: 합계 약 ${nf.format(sum(allMonthly))}회`,
              ),
            allYahoo.length > 1 &&
              t(
                `・Yahoo! JAPAN検索結果件数（${allYahoo.length}キーワード）：合計 約${nf.format(sum(allYahoo))}件`,
                `・Yahoo! JAPAN 검색 결과 수 (키워드 ${allYahoo.length}개): 합계 약 ${nf.format(sum(allYahoo))}건`,
              ),
            sourceLine,
          ]
        : [],
    ),
    section(t("■ 日本市場の動き・お取り扱いメリット", "■ 일본 시장 동향·취급 메리트"), [
      newsLine,
      japan.trendNote && `・${japan.trendNote}`,
      ...merits.map((m) => `・${m}`),
    ]),
    // 브랜드 스토리: 입력한 줄만(최대 3줄), 정리된 순수 텍스트로 (brand-story.ts)
    section(
      t("■ ブランドストーリー", "■ 브랜드 스토리"),
      storyLines(p, lang).map((l) => `・${l}`),
    ),
    opts.sheetUrl && t(`製品シート（画像・成分表）：${opts.sheetUrl}`, `제품 시트(이미지·성분표): ${opts.sheetUrl}`),
    opts.sheetUrl && "",
    t(
      "詳細資料・全成分表・サンプル・お取引条件をご案内できます。",
      "상세 자료·전 성분표·샘플·거래 조건을 안내해 드릴 수 있습니다.",
    ),
    t(
      "ご希望の内容をお知らせいただけましたら、すぐにお送りいたします。",
      "원하시는 내용을 알려 주시면 바로 보내 드리겠습니다.",
    ),
    t("ご検討のほど、何卒よろしくお願い申し上げます。", "검토 부탁드립니다. 감사합니다."),
    "",
    "――――――――――――――――",
    s.company || ph("会社名", "회사명"),
    [s.title, s.name || ph("担当者名", "담당자명")].filter(Boolean).join(" "),
    `Email${t("：", ": ")}${s.email || ph("メールアドレス", "이메일 주소")}`,
    s.phone && `TEL${t("：", ": ")}${s.phone}`,
    s.website && `Web${t("：", ": ")}${s.website}`,
    "――――――――――――――――",
  ]);

  return {
    subject: t(`【ご提案】韓国で実績のある${productName}のご紹介`, `【제안】한국에서 실적이 있는 ${productLabel} 소개`),
    body,
  };
}

const sum = (rows: { monthlyVolume: number | null }[]) => rows.reduce((a, r) => a + (r.monthlyVolume ?? 0), 0);

/** 일본 바이어 발송용 순수 텍스트 제안서 */
export const generateJa = (input: AssessmentInput, opts?: ProposalOptions): ProposalText => buildProposal(input, "ja", opts);

/** 일본어 초안에 남아 있는 한글 줄 (번역 필요 경고용) */
export function findHangulLines(text: string): string[] {
  return text.split("\n").filter((l) => /[가-힣]/.test(l));
}
