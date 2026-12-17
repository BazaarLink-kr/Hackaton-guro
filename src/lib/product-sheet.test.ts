import { beforeEach, describe, expect, it, vi } from "vitest";

const findUnique = vi.fn(async () => null);
vi.mock("server-only", () => ({}));
vi.mock("@/lib/request-origin", () => ({ requestOrigin: async () => "http://x" }));
vi.mock("@/lib/prisma", () => ({ prisma: { product: { findUnique } } }));

const { getProductBySheetToken } = await import("./product-sheet");

describe("getProductBySheetToken", () => {
  beforeEach(() => findUnique.mockClear());

  it("토큰 형식이 아니면 DB를 조회하지 않는다", async () => {
    for (const bad of ["", "abc", "../../etc/passwd", "a b".repeat(10), "x".repeat(65)]) {
      expect(await getProductBySheetToken(bad)).toBeNull();
    }
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("형식이 맞으면 토큰으로 조회한다", async () => {
    await getProductBySheetToken("A".repeat(24));
    expect(findUnique).toHaveBeenCalledTimes(1);
    expect(findUnique.mock.calls[0]).toMatchObject([{ where: { sheetToken: "A".repeat(24) } }]);
  });
});
