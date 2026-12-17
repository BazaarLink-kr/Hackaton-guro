import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { IMAGE_BUCKET, IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/domain/catalog";

/**
 * 제품 이미지 저장소 (Supabase Storage, 공개 읽기 버킷).
 * 쓰기는 서버 전용 service role 키로만 한다 — 권한 확인은 호출하는 server action이 먼저 마친다.
 * 주소는 회사/제품/랜덤.webp(.jpg) 라서 추측할 수 없다.
 */
function storage(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const isImageStorageConfigured = () => !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;

let bucketReady = false;

/** 버킷이 없으면 만든다 (대시보드 수작업 없이 첫 업로드 때 한 번) */
async function ensureBucket(s: SupabaseClient): Promise<void> {
  if (bucketReady) return;
  const { error } = await s.storage.getBucket(IMAGE_BUCKET);
  if (error) {
    const created = await s.storage.createBucket(IMAGE_BUCKET, {
      public: true,
      fileSizeLimit: MAX_IMAGE_BYTES,
      allowedMimeTypes: Object.keys(IMAGE_TYPES),
    });
    // 동시에 다른 요청이 먼저 만들었으면 그대로 진행
    if (created.error && !/already exists/i.test(created.error.message)) throw created.error;
  }
  bucketReady = true;
}

export async function putImage(path: string, file: Blob): Promise<void> {
  const s = storage();
  if (!s) throw new Error("image storage not configured");
  await ensureBucket(s);
  const { error } = await s.storage.from(IMAGE_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
}

/** 실패해도 화면 동작은 막지 않는다 (남은 파일은 로그로 확인) */
export async function deleteImages(paths: string[]): Promise<void> {
  const s = storage();
  if (!s || !paths.length) return;
  const { error } = await s.storage.from(IMAGE_BUCKET).remove(paths);
  if (error) console.error("product image delete failed", paths, error.message);
}
