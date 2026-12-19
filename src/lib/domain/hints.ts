/**
 * 화면 항목의 마우스 오버 설명(툴팁). 항목 이름은 짧게 두고, "무엇을 하는 곳인지"는 여기 한 곳에서 관리한다.
 * 규칙: docs/plain-language.md
 */
import type { QuoteStatus, PaymentStatus } from "./deal";
import type { FollowUpStatus, ReplyStatus, SendStatus } from "./outreach";
import type { ScoreCategoryKey } from "./scoring";

/** 메뉴·단계 표시 공통 (href 기준) */
export const NAV_HINT: Record<string, string> = {
  "/": "지금 할 일과 단계별 진행 상황을 한 화면에서 봅니다.",
  "/products": "수출할 제품의 정보(성분·기능·사진)를 등록합니다. 이후 모든 단계가 이 정보를 씁니다.",
  "/market": "한국 판매 실적과 일본 검색량을 넣으면 일본에서 팔릴 가능성을 점수로 보여 줍니다.",
  "/proposals": "검증 결과로 바이어에게 보낼 일본어 제안서를 만들고, 보낸 제안을 관리합니다.",
  "/buyers": "BazaarLink가 소개한 바이어와 직접 등록한 거래처를 모아 봅니다.",
  "/buyers/match": "검증한 제품마다 어떤 바이어에게 먼저 제안하면 좋을지 순서를 추천합니다.",
  "/orders/quotes": "바이어에게 제시한 단가·최소 수량·납기 조건을 모아 봅니다.",
  "/orders": "주문·출고·청구·입금 상태를 기록하고 확인합니다.",
  "/orders/reorder": "지난 주문 간격으로 다시 주문할 때가 된 바이어를 보여 줍니다.",
  "/insights": "제안부터 재발주까지 단계별로 몇 건이 이어졌는지 봅니다.",
  "/insights/segments": "바이어 유형별로 회신·주문으로 이어진 비율을 비교합니다.",
  "/insights/evidence": "어떤 근거(한국 실적·검색량·뉴스)를 넣은 제안이 반응이 좋았는지 봅니다.",
};

export const navHint = (href: string): string => NAV_HINT[href] ?? "";

/** 사이드바 그룹·단계 표시 제목 (1~4단계) */
export const STEP_HINT: Record<1 | 2 | 3 | 4, string> = {
  1: "무료: 제품을 등록하고 시장성을 확인한 뒤 제안서까지 만듭니다.",
  2: "제품에 맞는 바이어를 BazaarLink가 찾아 소개합니다.",
  3: "바이어와 견적·주문·입금을 진행합니다.",
  4: "보낸 제안이 실제 주문으로 얼마나 이어졌는지 확인합니다.",
};

export const SCORE_CATEGORY_HINT: Record<ScoreCategoryKey, string> = {
  korea: "한국에서의 판매량·순위·리뷰 수. 바이어가 가장 먼저 보는 실적입니다.",
  japanSearch: "일본에서 제품명·성분·효과를 한 달에 몇 번 검색하는지 합산한 값입니다.",
  fit: "일본에서의 화제성과, 제품 타겟이 일본 고객과 맞는지를 봅니다.",
  completeness: "점수에 필요한 항목을 얼마나 채웠는지입니다. 빈 칸을 채우면 올라갑니다.",
};

export const GRADE_HINT: Record<"high" | "mid" | "low", string> = {
  high: "70점 이상: 지금 근거로 바로 제안해도 좋습니다.",
  mid: "40~69점: 제안은 가능하지만, 보완 필요 항목을 채우면 설득력이 올라갑니다.",
  low: "40점 미만: 실적·검색량 같은 근거를 더 모은 뒤 제안하는 것을 권합니다.",
};

export const MISSING_HINT = "비어 있는 항목입니다. 채우면 점수와 제안서 설득력이 올라갑니다.";

export const SEND_HINT: Record<SendStatus, string> = {
  DRAFT_READY: "제안서는 만들었지만 아직 보내지 않았습니다.",
  SENT: "메일을 보냈고, 보낸 날짜를 기록했습니다.",
};

export const REPLY_HINT: Record<ReplyStatus, string> = {
  UNKNOWN: "아직 회신 여부를 적지 않았습니다.",
  NO_REPLY: "기다렸지만 회신이 오지 않았습니다.",
  WAITING: "보낸 뒤 회신을 기다리는 중입니다.",
  REPLIED: "바이어에게서 회신이 왔습니다.",
};

export const FOLLOW_UP_HINT: Record<FollowUpStatus, string> = {
  NEEDED: "같은 바이어에게 새 제안을 다시 보내야 합니다.",
  DONE: "후속 제안을 마쳤습니다.",
  ON_HOLD: "당분간 진행하지 않습니다.",
  NEEDS_INFO: "바이어가 요청한 자료를 더 보내야 합니다.",
};

export const QUOTE_HINT: Record<QuoteStatus, string> = {
  DRAFT: "견적을 작성하고 있고 아직 보내지 않았습니다.",
  SENT: "바이어에게 견적을 보냈고 답을 기다립니다.",
  ACCEPTED: "바이어가 견적 조건을 받아들였습니다.",
  REJECTED: "조건이 맞지 않아 성사되지 않았습니다.",
};

export const PAYMENT_HINT: Record<PaymentStatus, string> = {
  PENDING: "아직 대금을 청구하지 않았습니다.",
  INVOICED: "청구서를 보냈고 입금을 기다립니다.",
  PARTIALLY_PAID: "대금 일부만 들어왔습니다.",
  PAID: "대금이 모두 들어왔습니다.",
  OVERDUE: "입금 기한이 지났습니다.",
};

/** 상태 목록 설명: "라벨: 설명" 줄을 묶어 표 머리글 툴팁으로 쓴다 */
export function legendHint<S extends string>(statuses: readonly S[], labels: Record<S, string>, hints: Record<S, string>): string {
  return statuses.map((s) => `${labels[s]}: ${hints[s]}`).join("\n");
}
