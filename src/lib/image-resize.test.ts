import { describe, expect, it } from "vitest";
import { fitWithin } from "./image-resize";

describe("fitWithin", () => {
  it("긴 변 1200, 비율 유지, 확대 안 함", () => {
    expect(fitWithin(4000, 3000)).toEqual({ w: 1200, h: 900 });
    expect(fitWithin(1000, 3000)).toEqual({ w: 400, h: 1200 });
    expect(fitWithin(800, 600)).toEqual({ w: 800, h: 600 });
  });
});
