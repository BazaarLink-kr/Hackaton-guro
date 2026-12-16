import { describe, expect, it } from "vitest";
import { verifyTurnstile } from "./turnstile-verify";

const fakeFetch = (body: unknown, ok = true) => (async () => new Response(JSON.stringify(body), { status: ok ? 200 : 500 })) as typeof fetch;

describe("verifyTurnstile", () => {
  it("passes only when Cloudflare says success", async () => {
    expect(await verifyTurnstile("t", { secret: "s", fetcher: fakeFetch({ success: true }) })).toBe(true);
    expect(await verifyTurnstile("t", { secret: "s", fetcher: fakeFetch({ success: false }) })).toBe(false);
  });
  it("fails closed without secret, without token, or on network error", async () => {
    expect(await verifyTurnstile("t", { secret: "", fetcher: fakeFetch({ success: true }) })).toBe(false);
    expect(await verifyTurnstile("", { secret: "s", fetcher: fakeFetch({ success: true }) })).toBe(false);
    const broken = (async () => {
      throw new Error("x");
    }) as typeof fetch;
    expect(await verifyTurnstile("t", { secret: "s", fetcher: broken })).toBe(false);
  });
  it("fails closed on a non-JSON response", async () => {
    const html = (async () => new Response("<html>", { status: 502 })) as typeof fetch;
    expect(await verifyTurnstile("t", { secret: "s", fetcher: html })).toBe(false);
  });
});
