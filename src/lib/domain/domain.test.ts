import { describe, expect, it } from "vitest";
import { aggregateKeywords, selectAppealKeywords } from "./keywords";
import { buyerSchema, computeKpi, deriveOutreachStage, outreachUpdateSchema, replyStatusForResponse } from "./outreach";
import { CATEGORY_HOOK, HEADLINE, findHangulLines, generateJa } from "./proposal-ja";
import { generateKo } from "./proposal-ko";
import { scoreAssessment } from "./scoring";
import { assessmentSchema, productSchema, validateProduct, validateRequired, type AssessmentFormInput } from "./types";

const empty: AssessmentFormInput = {
  product: { name: "", category: "", keyFunctions: "", keyIngredients: "" },
  korea: {},
  keywords: [],
  japan: {},
  sender: {},
};

const full: AssessmentFormInput = {
  product: {
    name: "테스트 세럼",
    nameJa: "テストセラム",
    brand: "TEST",
    category: "skincare",
    keyFunctions: "保湿、鎮静",
    keyIngredients: "CICA、ヒアルロン酸",
    targetAge: "20〜30代",
    targetGender: "FEMALE",
    targetNeeds: "肌荒れケア",
  },
  korea: {
    oliveYoungRank: 5,
    rankCategory: "스킨케어",
    reviewCount: 10_000,
    rating: 4.8,
    monthlySales: 20_000,
    salesHistoryNote: "2024 올영 어워즈 수상",
  },
  keywords: [
    { keyword: "テストセラム", type: "PRODUCT_NAME", monthlyVolume: 50_000, yoyChangePct: 60 },
    {
      keyword: "シカ 美容液",
      type: "INGREDIENT",
      monthlyVolume: 40_000,
      yoyChangePct: 50,
      source: "Google Keyword Planner",
      checkedAt: "2026-12-01",
    },
    { keyword: "鎮静 美容液", type: "FUNCTION", monthlyVolume: 10_000, yoyChangePct: 40 },
    { keyword: "", type: "FUNCTION", monthlyVolume: 999 }, // 빈 행 → 무시
  ],
  japan: { trendNote: "SNSで話題", buyerMeritNote: "初回ロット小ロット対応可" },
  sender: { company: "테스트상사", name: "홍길동", email: "a@example.com" },
};

const parse = (v: AssessmentFormInput) => assessmentSchema.parse(v);

describe("assessmentSchema", () => {
  it("빈 문자열을 null로 정규화하고 빈 키워드 행을 제거한다", () => {
    const r = parse({ ...full, product: { ...full.product, brand: "  " } });
    expect(r.product.brand).toBeNull();
    expect(r.keywords).toHaveLength(3);
  });

  it("필수 항목 누락을 검출한다", () => {
    expect(validateRequired(parse(empty))).toHaveLength(4);
    expect(validateRequired(parse(full))).toEqual([]);
  });

  it("제품등록: 제품 스키마만으로 정규화·필수 검사", () => {
    const p = productSchema.parse({ ...full.product, brand: "", targetGender: "" });
    expect(p.brand).toBeNull();
    expect(p.targetGender).toBeNull();
    expect(validateProduct(p)).toEqual([]);
    expect(validateProduct(productSchema.parse({ ...full.product, name: " ", category: "" }))).toEqual([
      "제품명을 입력하세요.",
      "카테고리를 선택하세요.",
    ]);
  });

  it("productSchema: 빈 성분·시험 행은 버리고 모르는 인증 키는 제외", () => {
    const p = productSchema.parse({
      ...full.product,
      ingredients: [
        { name: "Ectoin", amount: "10,000ppm", effect: "" },
        { name: " ", amount: "", effect: "" },
      ],
      tests: [{ item: "", result: "x", ref: "" }],
      certifications: ["vegan", "zzz", "vegan"],
      environments: ["dry"],
    });
    expect(p.ingredients).toHaveLength(1);
    expect(p.tests).toEqual([]);
    expect(p.certifications).toEqual(["vegan"]);
    expect(p.environments).toEqual(["dry"]);
  });

  it("productSchema: 새 필드가 없는 기존 제품도 통과한다", () => {
    const p = productSchema.parse(full.product);
    expect(p).toMatchObject({ volume: null, positioning: null, ingredients: [], tests: [], certifications: [], environments: [] });
  });

  it("validateProduct: 성분 표 또는 기존 주요 성분 중 하나가 있으면 통과", () => {
    expect(validateProduct(productSchema.parse({ ...full.product, keyIngredients: "", ingredients: [] }))).toContain(
      "성분을 1개 이상 입력하세요.",
    );
    expect(validateProduct(productSchema.parse({ ...full.product, keyIngredients: "CICA" }))).toEqual([]);
    expect(
      validateProduct(
        productSchema.parse({ ...full.product, keyIngredients: "", ingredients: [{ name: "CICA", amount: "", effect: "" }] }),
      ),
    ).toEqual([]);
  });
});

describe("aggregateKeywords", () => {
  it("유형별 합계·평균 증감률·커버리지를 계산한다", () => {
    const s = aggregateKeywords(parse(full).keywords);
    expect(s.totalVolume).toBe(100_000);
    expect(s.avgYoy).toBe(50);
    expect(s.typesCovered).toBe(3);
    expect(s.byType.INGREDIENT.totalVolume).toBe(40_000);
    expect(s.sources).toEqual(["Google Keyword Planner"]);
    expect(s.latestCheckedAt).toBe("2026-12-01");
  });

  it("조회수가 없는 키워드는 합계에서 제외한다", () => {
    const s = aggregateKeywords([
      {
        keyword: "a",
        type: "INGREDIENT",
        monthlyVolume: null,
        yoyChangePct: null,
        source: null,
        checkedAt: null,
        yahooWebHits: null,
        yahooShoppingHits: null,
        yahooCheckedAt: null,
        appealFlag: false,
      },
    ]);
    expect(s).toMatchObject({ count: 1, withVolume: 0, totalVolume: 0, avgYoy: null, typesCovered: 0 });
  });
});

describe("scoreAssessment", () => {
  it("빈 입력은 0점이고 모든 근거가 누락으로 표시된다", () => {
    const r = scoreAssessment(parse(empty));
    expect(r.total).toBe(0);
    expect(r.missing).toContain("올리브영 랭킹");
    expect(r.missing).toContain("일본 조회수 (키워드별)");
    expect(r.missing).toContain("바이어 취급 메리트 메모");
  });

  it("모든 근거가 최상위면 100점", () => {
    const r = scoreAssessment(parse(full));
    expect(r.missing).toEqual([]);
    expect(r.total).toBe(100);
    for (const c of r.breakdown) expect(c.score).toBe(c.max);
  });

  it("랭킹 구간 경계값", () => {
    const rank = (n: number) => scoreAssessment(parse({ ...empty, korea: { oliveYoungRank: n } })).breakdown[0].score;
    expect(rank(10)).toBe(15);
    expect(rank(11)).toBe(10);
    expect(rank(30)).toBe(10);
    expect(rank(100)).toBe(5);
    expect(rank(101)).toBe(2);
  });

  it("카테고리 점수는 상한을 넘지 않는다", () => {
    const r = scoreAssessment(parse({ ...full, korea: { ...full.korea, reviewCount: 10_000_000 } }));
    expect(r.breakdown[0].score).toBeLessThanOrEqual(40);
    expect(r.total).toBeLessThanOrEqual(100);
  });
});

describe("proposal templates", () => {
  it("일본어: 미입력 섹션은 생략하고 발신자는 플레이스홀더로 표시", () => {
    const { subject, body } = generateJa(parse({ ...empty, product: { ...full.product } }));
    expect(subject).toContain("テストセラム");
    expect(body).not.toContain("韓国での販売実績");
    expect(body).not.toContain("日本での検索需要");
    expect(body).toContain("【会社名】");
    expect(body).not.toMatch(/undefined|null|NaN/);
  });

  it("주 타겟: 연령대·성별을 합쳐 표기하고, 둘 다 없으면 타겟 줄을 생략한다", () => {
    const ja = generateJa(parse(full)).body;
    expect(ja).toContain("・ターゲット：20〜30代女性");
    expect(ja).toContain("20〜30代女性を中心とした新規顧客の取り込み");
    expect(generateKo(parse(full)).body).toContain("・타겟: 20~30대 여성");

    const genderOnly = generateJa(parse({ ...full, product: { ...full.product, targetAge: "", targetGender: "UNISEX" } })).body;
    expect(genderOnly).toContain("・ターゲット：男女");

    const none = parse({ ...full, product: { ...full.product, targetAge: "", targetGender: "" } });
    expect(none.product.targetGender).toBeNull();
    expect(generateJa(none).body).not.toContain("ターゲット：");
    expect(scoreAssessment(none).missing).toContain("타겟 연령대");
  });

  it("일본어: 입력된 수치를 포함한다", () => {
    const { body } = generateJa(parse(full));
    expect(body).toContain("合計 約100,000回");
    expect(body).toContain("10,000件");
    expect(body).toContain("・カテゴリ：スキンケア"); // 카테고리 일본어 치환
    expect(body).not.toContain("【会社名】");
  });

  it("한국어: 일본어 메일의 번역본 — 줄 구성이 같고 스코어 등 메일에 없는 내용은 없다", () => {
    for (const raw of [full, { ...empty, product: { ...full.product } }]) {
      const input = parse(raw);
      const ja = generateJa(input).body.split("\n");
      const ko = generateKo(input).body.split("\n");
      expect(ko.length).toBe(ja.length);
      expect(ko.join("\n")).not.toMatch(/스코어|보완 필요|undefined|null|NaN/);
    }
    const ko = generateKo(parse(full));
    expect(ko.subject).toContain("【제안】");
    expect(ko.body).toContain("리뷰 수: 10,000건");
    expect(ko.body).toContain("관련 키워드 3개 월간 검색 수: 합계 약 100,000회");
  });

  it("Yahoo 검색 결과 수는 월간 검색수가 아니라 검색 결과 건수로 표기", () => {
    const input = parse({
      ...full,
      keywords: [
        {
          keyword: "ナイアシンアミド",
          type: "INGREDIENT",
          monthlyVolume: 167,
          source: "Yahoo 검색",
          checkedAt: "2026-12-09",
        },
      ],
    });
    const ja = generateJa(input).body;
    expect(ja).toContain("・ナイアシンアミド（成分）：Yahoo! JAPAN検索結果 約167件");
    expect(ja).not.toContain("月間検索数");
    expect(ja).toContain("※出典：Yahoo! JAPAN検索（2026-12-09時点）");
    expect(findHangulLines(ja).some((l) => l.includes("검색"))).toBe(false);
    expect(generateKo(input).body).toContain("・ナイアシンアミド (성분): Yahoo! JAPAN 검색 결과 약 167건");
  });

  it("첫 줄은 수요 흐름 헤드라인 + 카테고리별 매대 문장, 본문은 spec 순서", () => {
    const body = generateJa(parse(full)).body;
    const lines = body.split(String.fromCharCode(10)).filter(Boolean);
    expect(lines[1]).toBe(HEADLINE.ja); // 宛名 다음 첫 문장
    expect(lines[2]).toBe(CATEGORY_HOOK.skincare.ja);
    const order = [
      "■ 製品・ターゲット概要",
      "■ 韓国での販売実績",
      "■ 日本での検索需要",
      "■ 日本市場の動き・お取り扱いメリット",
      "詳細資料・全成分表・サンプル・お取引条件",
    ];
    const idx = order.map((h) => body.indexOf(h));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);

    const makeup = generateJa(parse({ ...full, product: { ...full.product, category: "makeup" } })).body;
    expect(makeup).toContain(CATEGORY_HOOK.makeup.ja);
    // 알 수 없는 카테고리 값은 기타 문장으로
    const legacy = generateJa(parse({ ...full, product: { ...full.product, category: "세럼/에센스" } })).body;
    expect(legacy).toContain(CATEGORY_HOOK.other.ja);
  });

  it("브랜드 스토리: 메리트 섹션 다음·상세 자료 안내 앞에 채운 줄만 ・ 불릿으로, 장식 기호·느낌표 없이", () => {
    const story = {
      ...full,
      product: {
        ...full.product,
        storyOrigin: "피부과 상담 고객의 요청으로 개발!!",
        storyOriginJa: "皮膚科の相談で寄せられた声から開発しました！★",
        storyPoint: "",
        storyPointJa: "",
        storyUsage: "아침저녁 스킨케어 첫 단계",
        storyUsageJa: "朝晩のスキンケアの最初のステップに",
      },
    };
    const ja = generateJa(parse(story)).body;
    const lines = ja.split("\n");
    const at = lines.indexOf("■ ブランドストーリー");
    expect(at).toBeGreaterThan(lines.findIndex((l) => l.startsWith("■ 日本市場の動き")));
    expect(lines.slice(at + 1, at + 3)).toEqual(["・皮膚科の相談で寄せられた声から開発しました", "・朝晩のスキンケアの最初のステップに"]);
    expect(lines[at + 3]).toBe("");
    expect(lines[at + 4]).toContain("詳細資料");
    expect(ja).not.toMatch(/[！!★]/);

    const ko = generateKo(parse(story)).body;
    expect(ko).toContain("■ 브랜드 스토리\n・피부과 상담 고객의 요청으로 개발\n・아침저녁 스킨케어 첫 단계\n");
    expect(ko.split("\n")).toHaveLength(lines.length);
  });

  it("브랜드 스토리: 하나도 입력하지 않으면 섹션을 생략한다", () => {
    expect(generateJa(parse(full)).body).not.toContain("ブランドストーリー");
    expect(generateKo(parse(full)).body).not.toContain("브랜드 스토리");
  });

  it("브랜드 스토리: 한 줄 길이 제한 (한국어 60자, 일본어 80자)", () => {
    const tooLong = productSchema.safeParse({ ...full.product, storyOrigin: "가".repeat(61) });
    expect(tooLong.success).toBe(false);
    expect(productSchema.safeParse({ ...full.product, storyOrigin: "가".repeat(60), storyOriginJa: "あ".repeat(80) }).success).toBe(true);
    expect(productSchema.safeParse({ ...full.product, storyUsageJa: "あ".repeat(81) }).success).toBe(false);
  });

  it("스팸 회피: ★ 등 장식 기호를 쓰지 않고 평점은 점수로 표기", () => {
    const ja = generateJa(parse(full)).body;
    expect(ja).not.toMatch(/[★☆🔥]|!!!/);
    expect(ja).toContain("・評価：4.8点（5点満点）");
    expect(generateKo(parse(full)).body).toContain("・평점: 4.8점 (5점 만점)");
  });

  it("뉴스 한 줄: 입력 시 출처·시점과 함께 한 줄, 미입력 시 생략", () => {
    const withNews = parse({
      ...full,
      japan: { ...full.japan, newsLine: "韓国化粧品の対日輸出が増加", newsSource: "テスト出典", newsDate: "2026年1月" },
    });
    expect(generateJa(withNews).body).toContain("・韓国化粧品の対日輸出が増加（テスト出典、2026年1月）");
    expect(generateKo(withNews).body).toContain("・韓国化粧品の対日輸出が増加 (テスト出典, 2026年1月)");
    expect(generateJa(parse(full)).body).not.toContain("対日輸出");
  });

  it("검색 수요 섹션은 핵심 키워드 최대 3개만 노출, 합계는 전체 키워드 기준", () => {
    const input = parse({
      ...full,
      keywords: [
        ...full.keywords.slice(0, 3),
        { keyword: "ヒアルロン酸 美容液", type: "INGREDIENT", monthlyVolume: 5_000 },
      ],
    });
    const body = generateJa(input).body;
    expect(body).not.toContain("ヒアルロン酸 美容液（");
    expect(body).toContain("関連キーワード4件の月間検索数：合計 約105,000回");
  });

  it("일본어 초안의 한글 줄을 찾아낸다", () => {
    const { body } = generateJa(parse(full));
    expect(findHangulLines(body).some((l) => l.includes("올영 어워즈"))).toBe(true);
  });
});

describe("computeKpi", () => {
  it("평가 0건이면 평균 점수는 null (— 표시)", () => {
    expect(computeKpi([], [])).toEqual({
      assessmentCount: 0,
      avgScore: null,
      sentCount: 0,
      repliedCount: 0,
      awaitingCount: 0,
      followUpNeededCount: 0,
      interestedCount: 0,
      sampleRequestedCount: 0,
      declinedCount: 0,
      actionDueCount: 0,
    });
  });

  it("발송·회신·신규 제안 건수를 집계한다", () => {
    const k = computeKpi(
      [80, 61],
      [
        { sendStatus: "SENT", replyStatus: "REPLIED", followUpStatus: "DONE" },
        { sendStatus: "SENT", replyStatus: "NO_REPLY", followUpStatus: "NEEDED" },
        { sendStatus: "SENT", replyStatus: "UNKNOWN", followUpStatus: null },
        { sendStatus: "DRAFT_READY", replyStatus: "UNKNOWN", followUpStatus: "NEEDED" },
      ],
    );
    expect(k).toMatchObject({ avgScore: 71, sentCount: 3, repliedCount: 1, awaitingCount: 2, followUpNeededCount: 2 });
  });

  it("반응·다음 액션 예정 건수", () => {
    const base = { sendStatus: "SENT" as const, replyStatus: "REPLIED" as const, followUpStatus: null };
    const k = computeKpi(
      [],
      [
        { ...base, responseType: "INTERESTED", nextActionDate: "2026-12-10" },
        { ...base, responseType: "SAMPLE_REQUESTED", nextActionDate: "2026-12-12" },
        { ...base, responseType: "DECLINED", nextActionDate: "2026-12-01" },
        { ...base, responseType: null, nextActionDate: "2026-12-20" },
      ],
      "2026-12-12",
    );
    expect(k).toMatchObject({ interestedCount: 1, sampleRequestedCount: 1, declinedCount: 1, actionDueCount: 2 });
  });
});

describe("deriveOutreachStage", () => {
  it("저장 필드에서 spec 4단계 상태를 파생한다", () => {
    expect(deriveOutreachStage({ sendStatus: "DRAFT_READY", replyStatus: "REPLIED", responseType: "INTERESTED" })).toBe("NOT_SENT");
    expect(deriveOutreachStage({ sendStatus: "SENT", replyStatus: "UNKNOWN" })).toBe("SENT");
    expect(deriveOutreachStage({ sendStatus: "SENT", replyStatus: "WAITING" })).toBe("SENT");
    expect(deriveOutreachStage({ sendStatus: "SENT", replyStatus: "REPLIED" })).toBe("REPLIED_UNCLASSIFIED");
    expect(deriveOutreachStage({ sendStatus: "SENT", replyStatus: "NO_REPLY" })).toBe("NO_RESPONSE");
    expect(deriveOutreachStage({ sendStatus: "SENT", replyStatus: "REPLIED", responseType: "SAMPLE_REQUESTED" })).toBe("SAMPLE_REQUESTED");
  });

  it("반응을 고르면 회신 상태가 맞춰진다", () => {
    expect(replyStatusForResponse("INTERESTED")).toBe("REPLIED");
    expect(replyStatusForResponse("NO_RESPONSE")).toBe("NO_REPLY");
    expect(replyStatusForResponse(null)).toBeUndefined();
  });

  it("업데이트 스키마: 빈 날짜는 null", () => {
    expect(outreachUpdateSchema.parse({ id: "x", nextActionDate: "" }).nextActionDate).toBeNull();
    expect(outreachUpdateSchema.parse({ id: "x", nextActionDate: "2026-12-20" }).nextActionDate).toBe("2026-12-20");
    expect(outreachUpdateSchema.safeParse({ id: "x", nextActionDate: "12/20" }).success).toBe(false);
  });
});

describe("buyerSchema", () => {
  it("필수값·이메일 형식을 검사하고 빈 값은 null", () => {
    expect(buyerSchema.safeParse({ companyName: "", segmentId: "" }).success).toBe(false);
    expect(buyerSchema.safeParse({ companyName: "A", segmentId: "s", email: "bad" }).success).toBe(false);
    const ok = buyerSchema.parse({ companyName: " A社 ", segmentId: "s", email: "", region: "" });
    expect(ok).toMatchObject({ companyName: "A社", email: null, region: null });
  });
});

describe("selectAppealKeywords", () => {
  const kw = (keyword: string, monthlyVolume: number | null, extra: Record<string, unknown> = {}) => ({
    keyword,
    monthlyVolume,
    yoyChangePct: null,
    source: null,
    checkedAt: null,
    appealFlag: false,
    ...extra,
  });

  it("지정이 없으면 조회수 → 전년비 → 출처/조회일 순으로 상위 3개 자동 추천", () => {
    const r = selectAppealKeywords([
      kw("a", 100),
      kw("b", 500),
      kw("c", 300, { yoyChangePct: 10 }),
      kw("d", 300, { yoyChangePct: 50 }),
      kw("e", null),
    ]);
    expect(r.mode).toBe("auto");
    expect(r.rows.map((x) => x.keyword)).toEqual(["b", "d", "c"]);
  });

  it("조회수·전년비가 같으면 출처가 있고 조회일이 최근인 키워드 우선", () => {
    const r = selectAppealKeywords([
      kw("a", 100),
      kw("b", 100, { source: "GKP", checkedAt: "2026-01-01" }),
      kw("c", 100, { source: "GKP", checkedAt: "2026-06-01" }),
    ]);
    expect(r.rows.map((x) => x.keyword)).toEqual(["c", "b", "a"]);
  });

  it("직접 지정한 키워드가 있으면 그것만 사용 (조회수 없는 지정 키워드는 제외)", () => {
    const r = selectAppealKeywords([
      kw("a", 900),
      kw("b", 10, { appealFlag: true }),
      kw("c", null, { appealFlag: true }),
    ]);
    expect(r.mode).toBe("manual");
    expect(r.rows.map((x) => x.keyword)).toEqual(["b"]);
  });
});

describe("제안서: 카탈로그 항목·제품 시트", () => {
  const catalog = parse({
    ...full,
    product: {
      ...full.product,
      volume: "30ml",
      positioning: "くすみケア美容液",
      ingredients: [
        { name: "Ectoin", amount: "10,000ppm", effect: "保湿・バリア" },
        { name: "ナイアシンアミド", amount: "", effect: "" },
      ],
      tests: [{ item: "肌のツヤ改善", result: "使用4週後 改善", ref: "KDRI-2025-1408" }],
      certifications: ["vegan"],
      environments: ["dry", "aircon"],
    },
  });
  const o = { sheetUrl: "https://x.app/sheet/T" };

  it("새 항목이 없는 기존 제품은 본문이 바뀌지 않는다", () => {
    expect(generateJa(parse(full)).body).toMatchSnapshot();
  });

  it("카탈로그 항목이 개요·시험인증 섹션에 들어간다", () => {
    const ja = generateJa(catalog).body;
    expect(ja).toContain("・容量：30ml");
    expect(ja).toContain("・特長：くすみケア美容液");
    expect(ja).toContain("・主要成分：\n　Ectoin 10,000ppm：保湿・バリア\n　ナイアシンアミド");
    expect(ja).toContain("・使用環境：乾燥した気候、冷暖房の室内");
    expect(ja).toContain("■ 試験・認証\n・肌のツヤ改善：使用4週後 改善（KDRI-2025-1408）\n・認証：ヴィーガン認証");
    const ko = generateKo(catalog).body;
    expect(ko).toContain("・주요 성분:\n　Ectoin 10,000ppm: 保湿・バリア");
    expect(ko).toContain("・사용 환경: 건조한 기후, 냉난방 실내");
    expect(ko).toContain("■ 시험·인증\n・肌のツヤ改善: 使用4週後 改善 (KDRI-2025-1408)\n・인증: 비건 인증");
  });

  it("시트 링크는 넘겼을 때만, CTA 앞에", () => {
    expect(generateJa(catalog, o).body).toMatch(/製品シート（画像・成分表）：https:\/\/x\.app\/sheet\/T\n\n詳細資料/);
    expect(generateKo(catalog, o).body).toContain("제품 시트(이미지·성분표): https://x.app/sheet/T");
    expect(generateJa(catalog).body).not.toContain("製品シート");
  });

  it("카탈로그 항목·시트 링크가 있어도 JA/KO 줄 수가 같다", () => {
    expect(generateJa(catalog, o).body.split("\n").length).toBe(generateKo(catalog, o).body.split("\n").length);
  });
});
