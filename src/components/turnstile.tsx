"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

/** Cloudflare Turnstile 사이트 키. 비어 있으면 위젯을 그리지 않는다 (Supabase CAPTCHA 도 꺼 둔 상태여야 함) */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type TurnstileApi = {
  render(el: HTMLElement, opts: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/**
 * 보안 확인 위젯. 토큰은 한 번만 쓸 수 있으므로 resetKey(폼의 제출 중 여부)가 바뀌면 새 토큰을 받는다.
 * 토큰은 Supabase Auth 가 검증한다 (Authentication → Attack Protection).
 */
export function Turnstile({ onToken, resetKey, language = "ko" }: { onToken: (token: string) => void; resetKey?: unknown; language?: "ko" | "ja" }) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const tokenCb = useRef(onToken);
  useEffect(() => {
    tokenCb.current = onToken;
  });

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !ready || !box.current || !window.turnstile) return;
    const api = window.turnstile;
    const id = api.render(box.current, {
      sitekey: TURNSTILE_SITE_KEY,
      theme: "auto",
      language,
      callback: (t: string) => tokenCb.current(t),
      "expired-callback": () => tokenCb.current(""),
      "error-callback": () => tokenCb.current(""),
    });
    widget.current = id;
    return () => {
      api.remove(id);
      widget.current = null;
    };
  }, [ready, language]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (widget.current && window.turnstile) {
      tokenCb.current("");
      window.turnstile.reset(widget.current);
    }
  }, [resetKey]);

  if (!TURNSTILE_SITE_KEY) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setReady(true)} />
      <div ref={box} className="flex min-h-[65px] justify-center" />
    </>
  );
}

/** 위젯 토큰 상태. 사이트 키가 없으면 waiting=false 라 토큰 없이 제출 가능 */
export function useCaptcha() {
  const [token, setToken] = useState("");
  return { token, setToken, waiting: Boolean(TURNSTILE_SITE_KEY) && !token };
}
