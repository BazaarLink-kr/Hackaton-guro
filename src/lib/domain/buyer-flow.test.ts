import { describe, expect, it } from "vitest";
import { filterBySource, groupSegmentsByChannel, poolNotice, segmentReturnPath, segmentsHref } from "./buyer-flow";

describe("세그먼트 화면 ↔ 바이어 등록 왕복 경로", () => {
  it("바이어 등록·CSV 등록에서 온 경우 해당 화면으로 돌아간다", () => {
    expect(segmentReturnPath("new")).toEqual({ href: "/buyers/new", label: "바이어 등록" });
    expect(segmentReturnPath("import")).toEqual({ href: "/buyers/import", label: "CSV 일괄 등록" });
  });

  it("허용되지 않은 값·외부 주소·배열은 무시한다", () => {
    expect(segmentReturnPath(undefined)).toBeNull();
    expect(segmentReturnPath("https://evil.example")).toBeNull();
    expect(segmentReturnPath("//evil.example")).toBeNull();
    expect(segmentReturnPath(["new"])).toBeNull();
    expect(segmentReturnPath("toString")).toBeNull();
  });

  it("세그먼트 화면 링크에 출발 화면을 싣는다", () => {
    expect(segmentsHref("new")).toBe("/buyers/segments?from=new");
    expect(segmentsHref("import")).toBe("/buyers/segments?from=import");
  });
});

describe("groupSegmentsByChannel", () => {
  it("채널 유형 순서대로 묶고, 그룹 안은 우선순위순, 빈 그룹은 뺀다", () => {
    const segs = [
      { id: "1", name: "EC B", channelType: "EC_PLATFORM", priority: "B" },
      { id: "2", name: "도매 C", channelType: "WHOLESALER", priority: "C" },
      { id: "3", name: "EC A", channelType: "EC_PLATFORM", priority: "A" },
      { id: "4", name: "도매 A", channelType: "WHOLESALER", priority: "A" },
    ] as const;
    expect(groupSegmentsByChannel([...segs]).map((g) => [g.label, g.segments.map((s) => s.name)])).toEqual([
      ["도매", ["도매 A", "도매 C"]],
      ["EC 플랫폼", ["EC A", "EC B"]],
    ]);
  });
});

describe("filterBySource", () => {
  const buyers = [
    { id: "a", introduced: true },
    { id: "b", introduced: false },
  ];
  it("intro는 소개 바이어, direct는 직접 등록, 그 외 값은 전체", () => {
    expect(filterBySource(buyers, "intro").map((b) => b.id)).toEqual(["a"]);
    expect(filterBySource(buyers, "direct").map((b) => b.id)).toEqual(["b"]);
    expect(filterBySource(buyers, undefined)).toHaveLength(2);
    expect(filterBySource(buyers, "x")).toHaveLength(2);
  });
});

describe("poolNotice", () => {
  it("제품이 없으면 제품등록 안내", () => {
    expect(poolNotice({ productCount: 0, poolCount: 5 })).toEqual({
      kind: "no-product",
      text: "제품을 등록하면 적합한 일본 바이어를 찾아 안내드립니다.",
    });
  });
  it("관심 바이어가 있으면 숫자를 보여 준다", () => {
    expect(poolNotice({ productCount: 2, poolCount: 3 })).toEqual({
      kind: "pool",
      text: "등록하신 제품 카테고리에 관심을 보인 일본 바이어가 3곳 있어요. BazaarLink가 검토해 적합한 바이어를 연결해 드립니다.",
    });
  });
  it("관심 바이어가 없으면 확인되면 안내", () => {
    expect(poolNotice({ productCount: 2, poolCount: 0 })).toEqual({
      kind: "waiting",
      text: "제안된 제품에 적합한 바이어가 확인되면 안내드릴 예정입니다.",
    });
  });
});