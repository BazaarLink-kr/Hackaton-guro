"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { requireWritable } from "@/lib/auth";
import { productScope } from "@/lib/org-scope";
import { NOT_FOUND_MESSAGE } from "@/lib/domain/access";
import {
  MAX_IMAGES,
  MAX_IMAGE_BYTES,
  asCover,
  imageExt,
  imagePathPrefix,
  isOwnedImagePath,
  readImages,
  withImage,
  withoutImage,
  type ProductImage,
} from "@/lib/domain/catalog";
import { deleteImages, isImageStorageConfigured, putImage } from "@/lib/product-images";

export type ImageActionResult = { ok: true; images: ProductImage[] } | { ok: false; errors: string[] };

const fail = (...errors: string[]): ImageActionResult => ({ ok: false, errors });

/** 쓰기 권한 + 이 회사 제품인지 확인하고 현재 이미지 목록을 돌려준다 */
type Loaded = { error: ImageActionResult } | { error?: undefined; orgId: string; images: ProductImage[] };

async function load(productId: string): Promise<Loaded> {
  if (!isDatabaseConfigured) return { error: fail("데이터베이스가 연결되지 않았습니다.") };
  if (!isImageStorageConfigured()) return { error: fail("이미지 저장소가 설정되지 않았습니다.") };
  const auth = await requireWritable();
  if (!auth.ok) return { error: fail(...auth.errors) };
  const orgId = auth.ctx.orgId;
  const p = await prisma.product.findFirst({ where: { id: productId, ...productScope(orgId) }, select: { images: true } });
  if (!p) return { error: fail(NOT_FOUND_MESSAGE) };
  return { orgId, images: readImages(p.images) };
}

async function save(productId: string, images: ProductImage[]) {
  await prisma.product.update({ where: { id: productId }, data: { images } });
  revalidatePath(`/products/${productId}/edit`);
}

const dim = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 4000 ? n : null;
};

/** 브라우저에서 줄인 WebP 1장 올리기 (fd: file, w, h) */
export async function uploadProductImage(productId: string, fd: FormData): Promise<ImageActionResult> {
  const ctx = await load(productId);
  if (ctx.error) return ctx.error;
  if (ctx.images.length >= MAX_IMAGES) return fail(`이미지는 ${MAX_IMAGES}장까지 올릴 수 있습니다.`);

  const file = fd.get("file");
  const w = dim(fd.get("w"));
  const h = dim(fd.get("h"));
  const ext = file instanceof Blob ? imageExt(file.type) : null;
  if (!(file instanceof Blob) || !ext) return fail("이미지 형식이 올바르지 않습니다.");
  if (file.size > MAX_IMAGE_BYTES) return fail("이미지가 너무 큽니다 (최대 1MB).");
  if (!w || !h) return fail("이미지 크기 정보가 올바르지 않습니다.");

  const path = `${imagePathPrefix(ctx.orgId, productId)}${randomUUID()}.${ext}`;
  try {
    await putImage(path, file);
  } catch (e) {
    console.error("product image upload failed", e);
    return fail("이미지를 저장하지 못했습니다. 잠시 후 다시 시도하세요.");
  }
  const images = withImage(ctx.images, { path, w, h });
  try {
    await save(productId, images);
  } catch (e) {
    console.error(e);
    await deleteImages([path]);
    return fail("이미지를 저장하지 못했습니다. 잠시 후 다시 시도하세요.");
  }
  return { ok: true, images };
}

export async function removeProductImage(productId: string, path: string): Promise<ImageActionResult> {
  const ctx = await load(productId);
  if (ctx.error) return ctx.error;
  // 다른 회사·제품 경로나 목록에 없는 경로는 저장소에서 지우지 않는다
  if (!isOwnedImagePath(path, ctx.orgId, productId) || !ctx.images.some((i) => i.path === path)) return fail(NOT_FOUND_MESSAGE);
  const images = withoutImage(ctx.images, path);
  await save(productId, images);
  await deleteImages([path]);
  return { ok: true, images };
}

export async function setCoverImage(productId: string, path: string): Promise<ImageActionResult> {
  const ctx = await load(productId);
  if (ctx.error) return ctx.error;
  if (!ctx.images.some((i) => i.path === path)) return fail(NOT_FOUND_MESSAGE);
  const images = asCover(ctx.images, path);
  await save(productId, images);
  return { ok: true, images };
}
