import { MAX_IMAGE_BYTES } from "@/lib/domain/catalog";

/** 긴 변을 max 이하로 (비율 유지, 작은 이미지는 키우지 않음) */
export function fitWithin(w: number, h: number, max = 1200): { w: number; h: number } {
  const scale = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}

/**
 * 브라우저에서 이미지를 긴 변 1200px WebP(Safari는 JPEG)로 줄인다 (저장소 용량·전송량 절약).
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
  // 투명 PNG가 JPEG에서 검게 나오지 않도록 흰 바탕을 깐다
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b && b.type === type ? b : null), type, quality));
  // Safari는 WebP로 변환하지 못하고 PNG를 돌려주므로 JPEG로 대신한다
  const type = (await encode("image/webp", 0.8)) ? "image/webp" : "image/jpeg";
  const make = async (quality: number) => {
    const b = await encode(type, quality);
    if (!b) throw new Error("이미지를 변환하지 못했습니다. 다른 브라우저로 시도해 주세요.");
    return b;
  };
  let blob = await make(0.8);
  if (blob.size > MAX_IMAGE_BYTES) blob = await make(0.6);
  if (blob.size > MAX_IMAGE_BYTES) throw new Error("이미지가 너무 큽니다. 다른 이미지를 골라 주세요.");
  return { blob, w, h };
}
