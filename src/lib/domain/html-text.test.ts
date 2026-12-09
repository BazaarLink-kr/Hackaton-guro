import { describe, expect, it } from "vitest";
import { htmlToText } from "./html-text";

describe("htmlToText", () => {
  it("keeps title, product meta, JSON-LD and visible text; drops scripts and styles", () => {
    const html = `<html><head><title>벨모나 &amp; 앰플</title>
      <meta property="og:title" content="퓨어 비타씨13">
      <meta name="viewport" content="width=device-width">
      <script type="application/ld+json">{"@type":"Product","name":"X"}</script>
      <script>var secret = 1;</script><style>.a{color:red}</style></head>
      <body><h1>순수 비타민C 13%</h1><p>용량<br>5g × 10병</p><img src="a.png" alt="제품 사진">&#48708;</body></html>`;
    const t = htmlToText(html);
    expect(t).toContain("[title] 벨모나 & 앰플");
    expect(t).toContain("[meta og:title] 퓨어 비타씨13");
    expect(t).not.toContain("viewport");
    expect(t).toContain('[json-ld] {"@type":"Product","name":"X"}');
    expect(t).not.toContain("secret");
    expect(t).not.toContain("color:red");
    expect(t).toContain("순수 비타민C 13%\n용량\n5g × 10병");
    expect(t).toContain("[이미지: 제품 사진]");
    expect(t).toContain("비");
  });
});
