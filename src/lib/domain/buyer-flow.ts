import { CHANNEL_LABEL, CHANNEL_TYPES, type ChannelType, type Priority } from "./outreach";

/** 세그먼트가 없어 바이어 등록이 막힌 경우: 세그먼트 화면으로 보냈다가 원래 화면으로 돌아오는 경로 */
const RETURN_TARGETS = {
  new: { href: "/buyers/new", label: "바이어 등록" },
  import: { href: "/buyers/import", label: "CSV 일괄 등록" },
} as const;

export type SegmentFrom = keyof typeof RETURN_TARGETS;

export const segmentsHref = (from: SegmentFrom) => `/buyers/segments?from=${from}`;

/** 쿼리값을 허용 목록으로만 해석한다(임의 주소로 보내는 링크 방지) */
export function segmentReturnPath(from: unknown): { href: string; label: string } | null {
  if (typeof from !== "string" || !Object.hasOwn(RETURN_TARGETS, from)) return null;
  return RETURN_TARGETS[from as SegmentFrom];
}

/** 바이어 유형 선택 목록: 채널 유형(큰 분류) 순서로 묶고, 그룹 안은 우선순위 → 이름 순 */
export function groupSegmentsByChannel<S extends { name: string; channelType: ChannelType; priority: Priority }>(segments: S[]) {
  return CHANNEL_TYPES.map((channel) => ({
    channel,
    label: CHANNEL_LABEL[channel],
    segments: segments
      .filter((s) => s.channelType === channel)
      .sort((a, b) => a.priority.localeCompare(b.priority) || a.name.localeCompare(b.name)),
  })).filter((g) => g.segments.length > 0);
}

export type BuyerSource = "intro" | "direct";
export const parseBuyerSource = (v: unknown): BuyerSource | undefined => (v === "intro" || v === "direct" ? v : undefined);

/** 경로 필터: BazaarLink 소개 / 직접 등록 / 그 외 값은 전체 */
export function filterBySource<B extends { introduced: boolean }>(buyers: B[], source: unknown): B[] {
  const s = parseBuyerSource(source);
  if (!s) return buyers;
  return buyers.filter((b) => b.introduced === (s === "intro"));
}

export type PoolNotice = { kind: "no-product" | "pool" | "waiting"; text: string };

/** 소개 대기 안내: 연결 가능한 바이어 수(숫자만)를 보여 주고, 없으면 확인되면 안내한다고 알린다 */
export function poolNotice({ productCount, poolCount }: { productCount: number; poolCount: number }): PoolNotice {
  if (productCount === 0) return { kind: "no-product", text: "제품을 등록하면 적합한 일본 바이어를 찾아 안내드립니다." };
  if (poolCount > 0)
    return {
      kind: "pool",
      text: `등록하신 제품 카테고리에 관심을 보인 일본 바이어가 ${poolCount}곳 있어요. BazaarLink가 검토해 적합한 바이어를 연결해 드립니다.`,
    };
  return { kind: "waiting", text: "제안된 제품에 적합한 바이어가 확인되면 안내드릴 예정입니다." };
}