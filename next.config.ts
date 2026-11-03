import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents는 일부러 켜지 않는다.
  // 켜면 로그인 정보를 읽는 화면마다 <Suspense> 처리가 필요해 비개발자가 막히기 쉽다.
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
