import { describe, expect, it } from "vitest";
import { extractProductByRules } from "./product-rules";

const page = (body: string, head = "") => `<html><head>${head}</head><body>${body}</body></html>`;

describe("extractProductByRules", () => {
  it("reads name/brand from JSON-LD and maps highlighted ingredients/functions to Japanese in page order", () => {
    const html = page(
      `<nav><li>밸런스 크림</li><li>인체줄기세포배양액 함유 앰플</li></nav>
       <p>순수 비타민C인 아스코빅애씨드 13%에 글루타티온, 알파-비사보롤과 판테놀을 함께 담은 수분 기반 앰플입니다.</p>
       <p>제품 표시 정보상 미백 기능성 화장품으로 표기되어 있습니다.</p>
       <p>AHA·BHA·레티놀 제품과 함께 사용할 때는 주의하세요. 따가움이 있으면 중단하세요.</p>
       <p>밸런스 세럼과 무엇이 다른가요? 세럼은 병풀잎수 51% 이상으로 소개되는 제품입니다.</p>
       <p>자료상 대상: 40대 이상 성인 여성 20명이 참여한 사용감 조사입니다.</p>
       <img alt="30대 초반 한국인 여성 모델 · AI 연출">
       <p>아침에 사용할 경우 자외선 차단제를 함께 사용하는 것이 좋습니다.</p>
       <p>전성분: 정제수, 아스코빅애씨드(13%), 부틸렌글라이콜, 토코페롤 등이 들어 있습니다.</p>`,
      `<title>벨모나 공식몰 I CHOOSE YOURSELF</title>
       <meta property="og:site_name" content="벨모나">
       <script type="application/ld+json">{"@graph":[{"@type":"Organization","name":"BELLMONA"},
         {"@type":"Product","name":"벨모나 퓨어 비타씨13 밸런스 앰플"}]}</script>`,
    );
    const r = extractProductByRules(html);
    expect(r.name).toBe("벨모나 퓨어 비타씨13 밸런스 앰플");
    expect(r.brand).toBe("BELLMONA");
    expect(r.category).toBe("skincare");
    expect(r.keyIngredients).toBe("アスコルビン酸(純粋ビタミンC) 13%、グルタチオン、ビサボロール、パンテノール");
    // 주의사항·다른 제품·전성분 미량 성분은 제외
    expect(r.keyIngredients).not.toMatch(/レチノール|サリチル酸|ツボクサ|ヒト幹細胞|トコフェロール/);
    expect(r.keyFunctions).toContain("美白機能性化粧品(韓国)");
    expect(r.keyFunctions).not.toContain("紫外線カット"); // 사용법 안내의 "자외선 차단제"는 기능 아님
    expect(r.keyFunctions).not.toContain("トーンケア"); // 미백 기능성이 있으면 중복 제외
    // 시험 대상·이미지 설명은 타겟 근거가 아님
    expect(r.targetAge).toBe("");
    expect(r.nameJa).toBe("");
    expect(r.targetNeeds).toBe("");
    expect(r.evidence.find((e) => e.field === "keyIngredients")?.source).toContain("아스코빅애씨드 13%");
  });

  it("falls back to og:title with site name removed, and to the full ingredient list when there is no highlight sentence", () => {
    const html = page(
      `<p>전성분: 정제수, 나이아신아마이드, 히알루론산, 세라마이드엔피가 들어 있는 크림입니다.</p>
       <p>20대와 30대 여성의 건조한 피부를 위한 보습 크림입니다.</p>`,
      `<meta property="og:title" content="데일리 수분 크림 | 샘플몰"><meta property="og:site_name" content="샘플몰">`,
    );
    const r = extractProductByRules(html);
    expect(r.name).toBe("데일리 수분 크림");
    expect(r.brand).toBe("샘플몰");
    expect(r.category).toBe("skincare");
    expect(r.keyIngredients).toBe("ナイアシンアミド、ヒアルロン酸、セラミド");
    expect(r.keyFunctions).toContain("保湿");
    expect(r.targetAge).toBe("20〜30代");
  });

  it("returns empty fields instead of guessing when the page has nothing usable", () => {
    const r = extractProductByRules(page("<p>짧은 글</p>"));
    expect(r).toMatchObject({ name: "", brand: "", category: "", keyIngredients: "", keyFunctions: "", targetAge: "" });
    expect(r.evidence).toEqual([]);
  });
});
