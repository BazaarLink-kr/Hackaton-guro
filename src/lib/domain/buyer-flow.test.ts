import { describe, expect, it } from "vitest";
import { segmentReturnPath, segmentsHref } from "./buyer-flow";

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
