import type { AssessmentInput } from "./types";
import { buildProposal, type ProposalOptions, type ProposalText } from "./proposal-ja";

/**
 * 한국어 초안 = 일본어 발송본의 한국어 번역(검토용).
 * 일본어 메일과 줄 구성이 같고, 스코어·보완 항목처럼 일본어 메일에 없는 내용은 넣지 않는다
 * (스코어·보완 항목은 상세 화면의 스코어 카드에서 확인).
 */
export const generateKo = (input: AssessmentInput, opts?: ProposalOptions): ProposalText => buildProposal(input, "ko", opts);
