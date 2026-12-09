import { KEYWORD_TYPES, KEYWORD_TYPE_LABEL, type AssessmentInput } from "./types";
import { aggregateKeywords } from "./keywords";
import { joinLines, section, type ProposalText } from "./proposal-ja";
import type { ScoreResult } from "./scoring";

const nf = new Intl.NumberFormat("ko-KR");
const pct = (v: number) => `${v > 0 ? "+" : ""}${v}%`;
const need = (label: string) => `[보완 필요: ${label}]`;

/**
 * 내부 검토용 한국어 제안서. 점수·근거를 함께 싣고, 미입력 수치는 [보완 필요]로 표시.
 * 구성은 일본어 버전과 동일하게 맞춰 수치 점검이 쉽도록 한다.
 */
export function generateKo(input: AssessmentInput, score: ScoreResult): ProposalText {
  const { product: p, korea: k, japan, sender: s } = input;
  const kw = aggregateKeywords(input.keywords);

  const keywordLines = KEYWORD_TYPES.flatMap((t) =>
    input.keywords
      .filter((r) => r.type === t)
      .map(
        (r) =>
          `  ・${r.keyword} (${KEYWORD_TYPE_LABEL[t].ko}): ` +
          (r.monthlyVolume !== null ? `월 ${nf.format(r.monthlyVolume)}회` : need("검색량")) +
          (r.yoyChangePct !== null ? ` (전년 대비 ${pct(r.yoyChangePct)})` : "") +
          (r.source ? ` / 출처: ${r.source}` : "") +
          (r.checkedAt ? ` / ${r.checkedAt} 조회` : ""),
      ),
  );

  const body = joinLines([
    "[내부 검토용] 일본 바이어 제안서 초안",
    "",
    section(`■ 수요 스코어: ${score.total} / 100`, [
      ...score.breakdown.map((c) => `・${c.label}: ${c.score} / ${c.max}`),
    ]),
    score.missing.length > 0 && section("■ 보완 필요 항목", score.missing.map((m) => `・${m}`)),
    "────────────────",
    "",
    section("■ 제품 개요", [
      `・제품명: ${p.name}${p.nameJa ? ` / ${p.nameJa}` : ` ${need("일본어 제품명")}`}${p.brand ? ` (${p.brand})` : ""}`,
      `・카테고리: ${p.category}`,
      `・핵심 기능: ${p.keyFunctions}`,
      `・주요 성분: ${p.keyIngredients}`,
    ]),
    section("■ 일본 내 화제성·타겟", [
      `・타겟 연령대: ${p.targetAge ?? need("타겟 연령대")}`,
      `・타겟 니즈: ${p.targetNeeds ?? need("타겟 니즈")}`,
      `・화제성: ${japan.trendNote ?? need("일본 내 화제성 근거")}`,
    ]),
    section("■ 한국 내 실적", [
      `・올리브영 랭킹: ${
        k.oliveYoungRank !== null
          ? `${k.rankCategory ? `${k.rankCategory} ` : ""}${k.oliveYoungRank}위`
          : need("랭킹")
      }`,
      `・리뷰 수: ${k.reviewCount !== null ? `${nf.format(k.reviewCount)}건` : need("리뷰 수")}`,
      `・평점: ${k.rating !== null ? `★${k.rating}` : need("평점")}`,
      `・월 판매량: ${k.monthlySales !== null ? `약 ${nf.format(k.monthlySales)}개` : need("판매량")}`,
      `・주요 판매 이력: ${k.salesHistoryNote ?? need("판매 이력")}`,
    ]),
    section("■ 일본 검색 수요", [
      kw.withVolume > 0
        ? `・관련 키워드 월간 검색량 합계: 약 ${nf.format(kw.totalVolume)}회`
        : `・${need("키워드별 일본 검색량")}`,
      ...keywordLines,
      `・전년 대비 평균: ${kw.avgYoy !== null ? pct(kw.avgYoy) : need("증감률")}`,
    ]),
    section("■ 바이어 취급 메리트", [`・${japan.buyerMeritNote ?? need("바이어 메리트 메모")}`]),
    "────────────────",
    "■ 발신자",
    `${s.company ?? need("회사명")} / ${[s.title, s.name].filter(Boolean).join(" ") || need("담당자")}`,
    `Email: ${s.email ?? need("이메일")}`,
    s.phone && `TEL: ${s.phone}`,
    s.website && `Web: ${s.website}`,
  ]);

  return {
    subject: `[검토] ${p.name} 일본 바이어 제안 (수요 스코어 ${score.total}점)`,
    body,
  };
}
