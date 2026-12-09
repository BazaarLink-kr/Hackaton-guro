import { KEYWORD_TYPES, KEYWORD_TYPE_LABEL, categoryJa, type AssessmentInput, type KeywordType } from "./types";
import { aggregateKeywords } from "./keywords";
import { isYahooSource } from "./yahoo-counts";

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

/**
 * 일본 바이어 발송용 제안서(ja)와 그 한국어 번역(ko)을 같은 로직으로 생성.
 * - 미입력 수치는 해당 줄을 생략하고(지어내지 않음), 발신자 미입력은 【】 플레이스홀더로 표시.
 * - ko는 ja와 줄 구성이 1:1로 같다. 사용자가 직접 입력한 문구(성분·기능·메모)는 원문 그대로 둔다.
 * - Yahoo 검색 결과 수는 "월간 검색수"가 아니므로 바이어에게는 검색 결과 건수로 표기한다.
 */
export function buildProposal(input: AssessmentInput, lang: Lang): ProposalText {
  const t = (ja: string, ko: string) => (lang === "ja" ? ja : ko);
  const nf = new Intl.NumberFormat(lang === "ja" ? "ja-JP" : "ko-KR");
  const { product: p, korea: k, japan, sender: s } = input;
  const kw = aggregateKeywords(input.keywords);
  const productName = p.nameJa || p.name;
  // 번역본에는 한국어 제품명을 괄호로 병기해 검토를 돕는다
  const productLabel = lang === "ko" && p.nameJa && p.nameJa !== p.name ? `${productName}(${p.name})` : productName;
  const category = t(categoryJa(p.category), p.category);
  const typeLabel = (type: KeywordType) => KEYWORD_TYPE_LABEL[type][lang];
  const ph = (ja: string, ko: string) => t(`【${ja}】`, `【${ko}】`);

  const hasKoreaData =
    k.oliveYoungRank !== null || k.reviewCount !== null || k.rating !== null || k.monthlySales !== null;

  const withVol = KEYWORD_TYPES.flatMap((type) =>
    input.keywords.filter((r) => r.type === type && r.monthlyVolume !== null),
  );
  const monthly = withVol.filter((r) => !isYahooSource(r.source));
  const yahoo = withVol.filter((r) => isYahooSource(r.source));
  const yoy = (v: number | null) => (v !== null ? t(`（前年比 ${pct(v)}）`, ` (전년 대비 ${pct(v)})`) : "");

  const sourceName = (src: string) => (isYahooSource(src) ? t("Yahoo! JAPAN検索", "Yahoo! JAPAN 검색") : src);
  const sourceLine =
    kw.sources.length || kw.latestCheckedAt
      ? t("　※出典：", "　※출처: ") +
        (kw.sources.map(sourceName).join(t("、", ", ")) || t("自社調べ", "자체 조사")) +
        (kw.latestCheckedAt ? t(`（${kw.latestCheckedAt}時点）`, ` (${kw.latestCheckedAt} 기준)`) : "")
      : null;

  // 메리트: 입력 메모 + 실제 입력된 근거가 있을 때만 일반 효과 문구 추가
  const merits = [
    japan.buyerMeritNote,
    hasKoreaData &&
      t("韓国市場で需要が検証された製品による、ラインナップの強化", "한국 시장에서 수요가 검증된 제품으로 라인업 강화"),
    kw.withVolume > 0 &&
      t("日本国内で検索需要が確認されている成分・機能による集客", "일본 내 검색 수요가 확인된 성분·기능을 통한 집객"),
    p.targetAge && t(`${p.targetAge}を中心とした新規顧客の取り込み`, `${p.targetAge} 중심의 신규 고객 유입`),
  ].filter((m): m is string => !!m);

  const body = joinLines([
    t("ご担当者様", "담당자님께"),
    "",
    t("突然のご連絡失礼いたします。", "갑작스러운 연락 실례합니다."),
    t(
      `${s.company || "【会社名】"}の${s.name || "【担当者名】"}と申します。`,
      `${s.company || ph("", "회사명")}의 ${s.name || ph("", "담당자명")}라고 합니다.`,
    ),
    "",
    t(
      `韓国で販売実績のある${category}「${productName}」について、`,
      `한국에서 판매 실적이 있는 ${category} 「${productLabel}」을(를)`,
    ),
    t(
      "日本市場における需要データとあわせてご紹介させていただきたく、ご連絡いたしました。",
      "일본 시장 수요 데이터와 함께 소개해 드리고자 연락드렸습니다.",
    ),
    "",
    section(t("■ 製品概要", "■ 제품 개요"), [
      t(`・製品名：${productName}`, `・제품명: ${productLabel}`) +
        (p.brand ? t(`（${p.brand}）`, ` (${p.brand})`) : ""),
      t(`・カテゴリ：${category}`, `・카테고리: ${category}`),
      t(`・主な機能：${p.keyFunctions}`, `・주요 기능: ${p.keyFunctions}`),
      t(`・主要成分：${p.keyIngredients}`, `・주요 성분: ${p.keyIngredients}`),
    ]),
    section(t("■ 日本市場での注目度・ターゲット", "■ 일본 시장 내 주목도·타겟"), [
      p.targetAge && t(`・ターゲット：${p.targetAge}`, `・타겟: ${p.targetAge}`),
      p.targetNeeds && t(`・ニーズ：${p.targetNeeds}`, `・니즈: ${p.targetNeeds}`),
      japan.trendNote && `・${japan.trendNote}`,
    ]),
    section(t("■ 韓国での販売実績", "■ 한국 내 판매 실적"), [
      k.oliveYoungRank !== null &&
        t(
          `・オリーブヤング ランキング：${k.rankCategory ? `${k.rankCategory}部門 ` : ""}${k.oliveYoungRank}位`,
          `・올리브영 랭킹: ${k.rankCategory ? `${k.rankCategory} 부문 ` : ""}${k.oliveYoungRank}위`,
        ),
      k.reviewCount !== null &&
        t(`・レビュー数：${nf.format(k.reviewCount)}件`, `・리뷰 수: ${nf.format(k.reviewCount)}건`),
      k.rating !== null && t(`・評価：★${k.rating}`, `・평점: ★${k.rating}`),
      k.monthlySales !== null &&
        t(`・月間販売数：約${nf.format(k.monthlySales)}個`, `・월 판매량: 약 ${nf.format(k.monthlySales)}개`),
      k.salesHistoryNote && `・${k.salesHistoryNote}`,
    ]),
    section(
      t("■ 日本での検索需要", "■ 일본 내 검색 수요"),
      withVol.length > 0
        ? [
            monthly.length > 0 &&
              t(
                `・関連キーワードの月間検索数：合計 約${nf.format(sum(monthly))}回`,
                `・관련 키워드 월간 검색 수: 합계 약 ${nf.format(sum(monthly))}회`,
              ),
            ...monthly.map(
              (r) =>
                t(
                  `　・${r.keyword}（${typeLabel(r.type)}）：月間 約${nf.format(r.monthlyVolume!)}回`,
                  `　・${r.keyword} (${typeLabel(r.type)}): 월 약 ${nf.format(r.monthlyVolume!)}회`,
                ) + yoy(r.yoyChangePct),
            ),
            yahoo.length > 0 &&
              t(
                `・Yahoo! JAPAN検索結果件数：合計 約${nf.format(sum(yahoo))}件`,
                `・Yahoo! JAPAN 검색 결과 수: 합계 약 ${nf.format(sum(yahoo))}건`,
              ),
            ...yahoo.map(
              (r) =>
                t(
                  `　・${r.keyword}（${typeLabel(r.type)}）：約${nf.format(r.monthlyVolume!)}件`,
                  `　・${r.keyword} (${typeLabel(r.type)}): 약 ${nf.format(r.monthlyVolume!)}건`,
                ) + yoy(r.yoyChangePct),
            ),
            kw.avgYoy !== null && t(`・前年比（平均）：${pct(kw.avgYoy)}`, `・전년 대비(평균): ${pct(kw.avgYoy)}`),
            sourceLine,
          ]
        : [],
    ),
    section(
      t("■ お取り扱いのメリット", "■ 취급 메리트"),
      merits.map((m) => `・${m}`),
    ),
    t(
      "ご興味をお持ちいただけましたら、サンプルや詳細資料をお送りいたします。",
      "관심이 있으시면 샘플과 상세 자료를 보내 드리겠습니다.",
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
export const generateJa = (input: AssessmentInput): ProposalText => buildProposal(input, "ja");

/** 일본어 초안에 남아 있는 한글 줄 (번역 필요 경고용) */
export function findHangulLines(text: string): string[] {
  return text.split("\n").filter((l) => /[가-힣]/.test(l));
}
