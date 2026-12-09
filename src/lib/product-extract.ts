import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { htmlToText } from "@/lib/domain/html-text";
import { extractProductByRules } from "@/lib/domain/product-rules";
export type { ExtractedProduct } from "@/lib/domain/product-rules";

// ───────── 제품 페이지 URL → 제품 정보 입력 필드 자동 추출 (규칙 기반) ─────────

const MAX_HTML_BYTES = 3_000_000;
const FETCH_TIMEOUT_MS = 15_000;

export class ExtractError extends Error {}

// ───────── 1. 페이지 가져오기 (내부망 주소 차단) ─────────

function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::") return true;
    if (v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80")) return true;
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return mapped ? isPrivateAddress(mapped[1]) : false;
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

async function assertPublicUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new ExtractError("URL 형식을 확인하세요. (예: https://www.example.com/product)");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new ExtractError("http/https 주소만 불러올 수 있습니다.");
  if (url.username || url.password) throw new ExtractError("계정 정보가 포함된 URL은 사용할 수 없습니다.");
  const addrs = await lookup(url.hostname, { all: true }).catch(() => {
    throw new ExtractError("사이트 주소를 찾을 수 없습니다.");
  });
  if (addrs.length === 0 || addrs.some((a) => isPrivateAddress(a.address)))
    throw new ExtractError("내부망·로컬 주소는 불러올 수 없습니다.");
  return url;
}

async function fetchHtml(raw: string): Promise<{ html: string; finalUrl: string }> {
  let url = await assertPublicUrl(raw);
  for (let hop = 0; hop < 4; hop++) {
    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ProductInfoImporter/1.0)",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "ko,ja;q=0.8,en;q=0.6",
      },
    }).catch((e: unknown) => {
      throw new ExtractError(
        e instanceof Error && e.name === "TimeoutError" ? "페이지 응답이 너무 느립니다." : "페이지를 불러오지 못했습니다.",
      );
    });

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new ExtractError("페이지 이동 주소가 없습니다.");
      url = await assertPublicUrl(new URL(loc, url).toString()); // 리다이렉트 대상도 다시 검사
      continue;
    }
    if (!res.ok) throw new ExtractError(`페이지를 불러오지 못했습니다. (HTTP ${res.status})`);
    const type = res.headers.get("content-type") ?? "";
    if (!/text\/html|application\/xhtml/.test(type)) throw new ExtractError("HTML 페이지가 아닙니다.");
    if (Number(res.headers.get("content-length") ?? 0) > MAX_HTML_BYTES) throw new ExtractError("페이지가 너무 큽니다.");
    const html = await res.text();
    if (html.length > MAX_HTML_BYTES) throw new ExtractError("페이지가 너무 큽니다.");
    return { html, finalUrl: url.toString() };
  }
  throw new ExtractError("페이지 이동(리다이렉트)이 너무 많습니다.");
}

// ───────── 2. 규칙 기반 추출 (외부 API·비용 없음) ─────────

export async function extractProductFromPage(rawUrl: string) {
  const { html, finalUrl } = await fetchHtml(rawUrl);
  const warnings: string[] = [];
  if (htmlToText(html).replace(/\s/g, "").length < 200)
    warnings.push("페이지에서 읽을 수 있는 텍스트가 적습니다. 이미지 위주이거나 브라우저에서 내용을 그리는 페이지일 수 있습니다.");
  return { product: extractProductByRules(html), warnings, finalUrl };
}
