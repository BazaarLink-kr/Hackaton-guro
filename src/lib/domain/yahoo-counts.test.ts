import { describe, expect, it } from "vitest";
import { parseYahooCounts, yahooSearchUrl } from "./yahoo-counts";

describe("parseYahooCounts", () => {
  it("웹 검색결과 수와 쇼핑 상품 수를 추출", () => {
    const html =
      '<div class="Hits__contents"><div class="Hits__item">約1,670件<span>1ページ目</span></div></div>' +
      '<script>{"sort":[],"totalHits":96536,"products":[]}</script>';
    expect(parseYahooCounts(html)).toEqual({ webHits: 1670, shoppingHits: 96536 });
  });

  it("JSON이 없으면 '商品をすべて見る（N件）' 문구에서 쇼핑 수 추출", () => {
    const html = '<div class="Hits__item">約12件</div><h3>シカの商品をすべて見る（2,345件）</h3>';
    expect(parseYahooCounts(html)).toEqual({ webHits: 12, shoppingHits: 2345 });
  });

  it("표시가 없으면 null (추정하지 않음)", () => {
    expect(parseYahooCounts("<html><body>検索結果はありません</body></html>")).toEqual({
      webHits: null,
      shoppingHits: null,
    });
  });

  it("검색 URL 인코딩", () => {
    expect(yahooSearchUrl("シカ 美容液")).toBe(
      "https://search.yahoo.co.jp/search?p=%E3%82%B7%E3%82%AB%20%E7%BE%8E%E5%AE%B9%E6%B6%B2",
    );
  });
});
