"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Star, X } from "lucide-react";
import { removeProductImage, setCoverImage, uploadProductImage, type ImageActionResult } from "@/app/(app)/products/image-actions";
import { MAX_IMAGES, publicImageUrl, type ProductImage } from "@/lib/domain/catalog";
import { resizeToWebp } from "@/lib/image-resize";
import { ReadOnlyHint } from "@/components/read-only";

/** 저장 전(신규 등록) 고른 이미지 — 브라우저에서 이미 줄인 WebP */
export type PendingImage = { id: string; blob: Blob; w: number; h: number; url: string };

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

export function imageFormData(img: { blob: Blob; w: number; h: number }): FormData {
  const fd = new FormData();
  fd.append("file", img.blob, "image");
  fd.append("w", String(img.w));
  fd.append("h", String(img.h));
  return fd;
}

type Tile = { key: string; src: string; onRemove: () => void; onCover?: () => void };

/**
 * 제품 이미지 (최대 3장, 첫 장이 대표). 고르면 브라우저에서 긴 변 1200px WebP로 줄인다.
 * - 수정 화면(productId 있음): 바로 저장소에 올리고, 삭제·대표 지정도 즉시 저장
 * - 신규 화면: 저장 버튼을 누를 때까지 화면에만 두고(pending), 제품 저장 직후 올린다
 */
export function ProductImages(
  props:
    | { productId: string; initial: ProductImage[]; onCount?: (n: number) => void; readOnly: boolean }
    | { productId: null; pending: PendingImage[]; onPending: (v: PendingImage[]) => void; readOnly: boolean },
) {
  const [saved, setSaved] = useState<ProductImage[]>(props.productId !== null ? props.initial : []);
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const router = useRouter();
  const apply = (r: ImageActionResult | null) => {
    if (!r) return setError("연결이 끊겼습니다. 잠시 후 다시 시도하세요.");
    if (!r.ok) return setError(r.errors.join(" "));
    setSaved(r.images);
    if (props.productId !== null) props.onCount?.(r.images.length);
    // 신규 등록 때 실패해 「이미지 일부를 올리지 못했습니다」 안내로 들어온 경우, 성공하면 안내를 내린다
    if (new URLSearchParams(window.location.search).has("images")) router.replace(window.location.pathname, { scroll: false });
  };
  // server action이 응답 대신 오류를 던질 때(네트워크 끊김·본문 크기 초과)도 화면에 안내
  const call = (fn: () => Promise<ImageActionResult>) => startTransition(async () => apply(await fn().catch(() => null)));

  const tiles: Tile[] = props.productId !== null
    ? saved.map((img, i) => ({
        key: img.path,
        src: publicImageUrl(SUPABASE_URL, img.path),
        onRemove: () => call(() => removeProductImage(props.productId, img.path)),
        onCover: i > 0 ? () => call(() => setCoverImage(props.productId, img.path)) : undefined,
      }))
    : props.pending.map((img, i) => ({
        key: img.id,
        src: img.url,
        onRemove: () => props.onPending(props.pending.filter((p) => p.id !== img.id)),
        onCover: i > 0 ? () => props.onPending([img, ...props.pending.filter((p) => p.id !== img.id)]) : undefined,
      }));

  function pick(file: File) {
    setError(null);
    startTransition(async () => {
      let img: Awaited<ReturnType<typeof resizeToWebp>>;
      try {
        img = await resizeToWebp(file);
      } catch (e) {
        return setError(e instanceof Error ? e.message : "이미지를 읽지 못했습니다.");
      }
      if (props.productId !== null) {
        apply(await uploadProductImage(props.productId, imageFormData(img)).catch(() => null));
      } else {
        props.onPending([...props.pending, { ...img, id: crypto.randomUUID(), url: URL.createObjectURL(img.blob) }]);
      }
    });
  }

  // 신규 화면 미리보기용 blob 주소는 화면을 떠날 때 정리
  const pendingRef = useRef<PendingImage[]>([]);
  useEffect(() => {
    if (props.productId === null) pendingRef.current = props.pending;
  });
  useEffect(() => () => pendingRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-3 gap-3">
        {tiles.map((t, i) => (
          <div key={t.key} className="relative overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800">
            {/* eslint-disable-next-line @next/next/no-img-element -- 이미 축소한 이미지(또는 blob 미리보기) */}
            <img src={t.src} alt={`제품 이미지 ${i + 1}`} className="aspect-square w-full object-contain" />
            {i === 0 && (
              <span className="absolute top-1.5 left-1.5 rounded bg-zinc-900/80 px-1.5 py-0.5 text-[11px] font-medium text-white">대표</span>
            )}
            {!props.readOnly && (
              <div className="absolute top-1.5 right-1.5 flex gap-1">
                {t.onCover && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={t.onCover}
                    aria-label={`이미지 ${i + 1}을 대표로`}
                    title="대표 이미지로"
                    className="rounded-full bg-white/90 p-1 text-zinc-700 shadow hover:bg-white disabled:opacity-50"
                  >
                    <Star className="size-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={t.onRemove}
                  aria-label={`이미지 ${i + 1} 삭제`}
                  className="rounded-full bg-white/90 p-1 text-zinc-700 shadow hover:bg-white disabled:opacity-50"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
        {tiles.length < MAX_IMAGES && !props.readOnly && (
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-zinc-300 text-sm text-zinc-500 hover:border-violet-400 hover:text-violet-700 disabled:opacity-60 dark:border-zinc-700"
          >
            {busy ? <Loader2 className="size-6 animate-spin" aria-hidden /> : <ImagePlus className="size-6" aria-hidden />}
            {busy ? "처리 중..." : "이미지 추가"}
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) pick(f);
          e.target.value = "";
        }}
      />
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {/* 데모 계정은 추가·삭제 버튼을 숨기므로 이유를 그 자리에 보여 준다 */}
      <ReadOnlyHint />
    </div>
  );
}
