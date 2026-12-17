import { MAX_IMAGE_BYTES } from "@/lib/domain/catalog";

/** 긴 변을 max 이하로 (비율 유지, 작은 이미지는 키우지 않음) */
export function fitWithin(w: number, h: number, max = 1200): { w: number; h: number } {
  const scale = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}

/**
 * 브라우저에서 이미지를 긴 변 1200px WebP로 줄인다 (저장소 용량·전송량 절약).
 * 1MB를 넘으면 품질을 낮춰 한 번 더 만든다.
 */
export async function resizeToWebp(file: File): Promise<{ blob: Blob; w: number; h: number }> {
  const bitmap = await createImageBitmap(file);
  const { w, h } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("이미지를 처리할 수 없는 브라우저입니다.");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const encode = (quality: number) =>
    new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b && b.type === "image/webp" ? resolve(b) : reject(new Error("WebP 변환을 지원하지 않는 브라우저입니다."))), "image/webp", quality),
    );
  let blob = await encode(0.8);
  if (blob.size > MAX_IMAGE_BYTES) blob = await encode(0.6);
  if (blob.size > MAX_IMAGE_BYTES) throw new Error("이미지가 너무 큽니다. 다른 이미지를 골라 주세요.");
  return { blob, w, h };
}
