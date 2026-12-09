/**
 * Yahoo! JAPAN 검색 결과 페이지(search.yahoo.co.jp/search?p=…)에서 참고 지표 추출.
 * - webHits: 상단 "約N件" (Yahoo가 표시하는 웹 검색결과 수 추정치)
 * - shoppingHits: 결과에 포함된 Yahoo!ショッピング 모듈의 상품 수
 * 월간 검색량이 아니므로 monthlyVolume·스코어에는 쓰지 않는다.
 */
export type YahooCounts = { webHits: number | null; shoppingHits: number | null };

const toInt = (s: string | undefined) => {
  if (!s) return null;
  const n = Number(s.replace(/,/g, ""));
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
};

export function parseYahooCounts(html: string): YahooCounts {
  const web = html.match(/class="Hits__item"[^>]*>\s*約?\s*([\d,]+)\s*件/);
  const shopping =
    html.match(/"totalHits"\s*:\s*(\d+)/) ?? html.match(/商品をすべて見る[（(]\s*([\d,]+)\s*件/);
  return { webHits: toInt(web?.[1]), shoppingHits: toInt(shopping?.[1]) };
}

export const yahooSearchUrl = (keyword: string) =>
  `https://search.yahoo.co.jp/search?p=${encodeURIComponent(keyword)}`;

/** Yahoo 조회로 채운 키워드의 출처 표기 (월간 검색량이 아닌 검색 결과 수임을 구분) */
export const YAHOO_SOURCE = "Yahoo 검색";
export const isYahooSource = (source: string | null | undefined) => source === YAHOO_SOURCE;
