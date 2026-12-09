import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // IMAP 클라이언트는 Node 전용 패키지라 번들하지 않고 런타임에 require
  serverExternalPackages: ["imapflow", "mailparser"],
  partialPrefetching: true,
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
