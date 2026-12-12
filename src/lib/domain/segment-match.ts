/**
 * 2단계 — 바이어 세그먼트 매칭.
 * 세그먼트의 우선순위·카테고리 선호(자유 입력)·타겟 적합도 메모와
 * 제품 카테고리·보유 수요 근거(한국 실적 / 화제성·뉴스)를 맞대어 추천 순서를 정한다.
 * 수치를 만들지 않고, 입력된 텍스트·근거 존재 여부만으로 판정한다.
 */

import type { Category } from "./types";

export type MatchSegment = {
  priority: "A" | "B" | "C";
  categoryPreference: string | null;
  targetFitNote: string | null;
};

export type MatchBuyer = {
  id: string;
  companyName: string;
  email: string | null;
  segment: MatchSegment & { name: string };
};

export type MatchProduct = {
  category: Category;
  /** 올리브영 랭킹·리뷰 수·판매량 중 하나라도 입력됨 */
  hasKoreaRecord: boolean;
  /** 화제성 메모 또는 뉴스 한 줄 입력됨 */
  hasTrendSignal: boolean;
};

export type BuyerMatch = {
  buyerId: string;
  companyName: string;
  segmentName: string;
  priority: "A" | "B" | "C";
  score: number;
  reasons: string[];
  /** 이 평가(또는 제품)로 이미 제안 기록이 있음 */
  alreadyProposed: boolean;
  hasEmail: boolean;
};

const PRIORITY_POINTS = { A: 30, B: 20, C: 10 } as const;

/** 카테고리 코드별로 세그먼트 선호 문구에서 찾을 단어 */
const CATEGORY_WORDS: Record<Category, string[]> = {
  skincare: ["스킨케어", "기초", "세럼", "스킨", "skincare", "スキンケア"],
  cleansing: ["클렌징", "세안", "cleansing", "クレンジング", "洗顔"],
  derma_functional: ["기능성", "더마", "성분", "derma", "機能性", "ダーマ", "成分"],
  mask_special: ["마스크", "팩", "스페셜", "mask", "マスク", "パック"],
  makeup: ["메이크업", "색조", "makeup", "メイク"],
  other: [],
};

const RECORD_WORDS = ["리뷰", "랭킹", "판매", "실적", "レビュー", "ランキング"];
const TREND_WORDS = ["화제", "트렌드", "SNS", "話題", "トレンド"];

const has = (text: string, words: string[]) => {
  const t = text.toLowerCase();
  return words.some((w) => t.includes(w.toLowerCase()));
};

export function matchBuyersForProduct(
  product: MatchProduct,
  buyers: MatchBuyer[],
  proposedBuyerIds: Iterable<string> = [],
): BuyerMatch[] {
  const proposed = new Set(proposedBuyerIds);

  return buyers
    .map((b) => {
      const seg = b.segment;
      const pref = `${seg.categoryPreference ?? ""} ${seg.targetFitNote ?? ""}`;
      const reasons: string[] = [`우선순위 ${seg.priority}`];
      let score = PRIORITY_POINTS[seg.priority];

      if (has(pref, CATEGORY_WORDS[product.category])) {
        score += 30;
        reasons.push("카테고리 선호 일치");
      } else if (has(pref, ["전반", "전체", "全般"])) {
        score += 15;
        reasons.push("카테고리 전반 취급");
      }
      if (product.hasKoreaRecord && has(pref, RECORD_WORDS)) {
        score += 20;
        reasons.push("한국 실적 중시 세그먼트");
      }
      if (product.hasTrendSignal && has(pref, TREND_WORDS)) {
        score += 20;
        reasons.push("화제성 중시 세그먼트");
      }
      const alreadyProposed = proposed.has(b.id);
      if (!alreadyProposed) score += 20;

      return {
        buyerId: b.id,
        companyName: b.companyName,
        segmentName: seg.name,
        priority: seg.priority,
        score,
        reasons,
        alreadyProposed,
        hasEmail: !!b.email,
      };
    })
    .sort(
      (a, b) =>
        Number(a.alreadyProposed) - Number(b.alreadyProposed) ||
        b.score - a.score ||
        a.companyName.localeCompare(b.companyName),
    );
}
