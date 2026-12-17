import "server-only";
import { prisma } from "@/lib/prisma";
import { requestOrigin } from "@/lib/request-origin";
import { isSheetToken, newSheetToken, sheetUrl } from "@/lib/domain/catalog";

/** 제품의 시트 토큰. 없으면(기능 이전에 등록한 제품) 만들어 저장한다. 호출 전에 소유 확인을 마칠 것 */
export async function ensureSheetToken(productId: string): Promise<string> {
  const p = await prisma.product.findUniqueOrThrow({ where: { id: productId }, select: { sheetToken: true } });
  if (p.sheetToken) return p.sheetToken;
  const token = newSheetToken();
  // 동시에 두 번 불려도 먼저 저장된 값을 쓴다
  const { count } = await prisma.product.updateMany({ where: { id: productId, sheetToken: null }, data: { sheetToken: token } });
  if (count) return token;
  return (await prisma.product.findUniqueOrThrow({ where: { id: productId }, select: { sheetToken: true } })).sheetToken!;
}

/** 제안서에 넣을 제품 시트 주소 */
export async function productSheetUrl(productId: string): Promise<string> {
  return sheetUrl(await requestOrigin(), await ensureSheetToken(productId));
}

/** 공개 시트 조회. 토큰 형식이 아니면 DB를 조회하지 않는다 */
export async function getProductBySheetToken(token: string) {
  if (!isSheetToken(token)) return null;
  return prisma.product.findUnique({
    where: { sheetToken: token },
    include: { organization: { select: { name: true } } },
  });
}
