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
