import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // IMAP 클라이언트는 Node 전용 패키지라 번들하지 않고 런타임에 require
  serverExternalPackages: ["imapflow", "mailparser"],
  partialPrefetching: true,
  // 개발 서버 좌측 하단 Next.js 표시(N 배지) 숨김. 컴파일·런타임 오류 표시는 그대로 뜸
  devIndicators: false,
  // 구 경로 → 「1 제품」 3단계 (제품등록 / 시장성 검증 / 제안). 쿼리는 그대로 전달됨
  async redirects() {
    return [
      { source: "/follow-ups", destination: "/proposals", permanent: false },
      { source: "/assessments/new", has: [{ type: "query", key: "parentId" }], destination: "/proposals/new", permanent: false },
      { source: "/assessments/new", has: [{ type: "query", key: "buyerId" }], destination: "/proposals/new", permanent: false },
      {
        source: "/assessments/new",
        has: [{ type: "query", key: "productId", value: "(?<productId>.+)" }],
        destination: "/market/:productId",
        permanent: false,
      },
      { source: "/assessments/new", destination: "/products/new", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
