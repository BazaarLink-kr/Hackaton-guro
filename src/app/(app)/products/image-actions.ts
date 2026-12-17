"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { requireWritable } from "@/lib/auth";
import { productScope } from "@/lib/org-scope";
import { NOT_FOUND_MESSAGE } from "@/lib/domain/access";
import {
  MAX_IMAGES,
  MAX_IMAGE_BYTES,
  asCover,
  imageExt,
  sniffImageType,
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
type Loaded =
  | { error: ImageActionResult }
  | { error?: undefined; orgId: string; images: ProductImage[]; raw: Prisma.InputJsonValue };

async function load(productId: string): Promise<Loaded> {
  if (!isDatabaseConfigured) return { error: fail("데이터베이스가 연결되지 않았습니다.") };
  if (!isImageStorageConfigured()) return { error: fail("이미지 저장소가 설정되지 않았습니다.") };
  const auth = await requireWritable();
  if (!auth.ok) return { error: fail(...auth.errors) };
  const orgId = auth.ctx.orgId;
  const p = await prisma.product.findFirst({ where: { id: productId, ...productScope(orgId) }, select: { images: true } });
  if (!p) return { error: fail(NOT_FOUND_MESSAGE) };
  return { orgId, images: readImages(p.images), raw: (p.images ?? []) as Prisma.InputJsonValue };
}

const SAVE_FAILED = "이미지 정보를 저장하지 못했습니다. 잠시 후 다시 시도하세요.";
const CONFLICT = "다른 화면에서 이미지가 바뀌었습니다. 새로고침한 뒤 다시 시도하세요.";

/**
 * 읽은 목록(prev)이 그대로일 때만 바꾼다 — 두 탭에서 동시에 올려 3장을 넘거나 서로 덮어쓰지 않게.
 * 반환: 저장됨 / 그 사이 바뀜(conflict) / 오류
 */
async function save(productId: string, prev: Prisma.InputJsonValue, next: ProductImage[]): Promise<"ok" | "conflict" | "error"> {
  try {
    const { count } = await prisma.product.updateMany({
      where: { id: productId, images: { equals: prev } },
      data: { images: next },
    });
    if (!count) return "conflict";
  } catch (e) {
    console.error("product images save failed", e);
    return "error";
  }
  revalidatePath(`/products/${productId}/edit`);
  return "ok";
}

const saveError = (r: "conflict" | "error") => fail(r === "conflict" ? CONFLICT : SAVE_FAILED);

const dim = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 4000 ? n : null;
};

/** 브라우저에서 줄인 WebP(Safari는 JPEG) 1장 올리기 (fd: file, w, h) */
export async function uploadProductImage(productId: string, fd: FormData): Promise<ImageActionResult> {
  const ctx = await load(productId);
  if (ctx.error) return ctx.error;
  if (ctx.images.length >= MAX_IMAGES) return fail(`이미지는 ${MAX_IMAGES}장까지 올릴 수 있습니다.`);

  const file = fd.get("file");
  const w = dim(fd.get("w"));
  const h = dim(fd.get("h"));
  if (!(file instanceof Blob)) return fail("이미지 형식이 올바르지 않습니다.");
  // 선언된 형식이 아니라 파일 내용으로 확인 (공개 버킷에 이미지가 아닌 파일이 올라가지 않게)
  const type = sniffImageType(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
  const ext = type && type === file.type ? imageExt(type) : null;
  if (!ext) return fail("이미지 형식이 올바르지 않습니다.");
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
  const saved = await save(productId, ctx.raw, images);
  if (saved !== "ok") {
    await deleteImages([path]);
    return saveError(saved);
  }
  return { ok: true, images };
}

export async function removeProductImage(productId: string, path: string): Promise<ImageActionResult> {
  const ctx = await load(productId);
  if (ctx.error) return ctx.error;
  // 다른 회사·제품 경로나 목록에 없는 경로는 저장소에서 지우지 않는다
  if (!isOwnedImagePath(path, ctx.orgId, productId) || !ctx.images.some((i) => i.path === path)) return fail(NOT_FOUND_MESSAGE);
  const images = withoutImage(ctx.images, path);
  const saved = await save(productId, ctx.raw, images);
  if (saved !== "ok") return saveError(saved);
  await deleteImages([path]);
  return { ok: true, images };
}

export async function setCoverImage(productId: string, path: string): Promise<ImageActionResult> {
  const ctx = await load(productId);
  if (ctx.error) return ctx.error;
  if (!ctx.images.some((i) => i.path === path)) return fail(NOT_FOUND_MESSAGE);
  const images = asCover(ctx.images, path);
  const saved = await save(productId, ctx.raw, images);
  if (saved !== "ok") return saveError(saved);
  return { ok: true, images };
}
