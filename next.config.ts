import type { NextConfig } from "next";

/** 브라우저는 이 서버하고만 통신한다. 개발 서버는 화면을 갈아 끼우려고 eval 과 웹소켓을 쓰므로 운영에서만 건다. */
const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  reactStrictMode: true,
  // 인터넷이 끊긴 사이에 고른 화면을 버리지 않고, 연결되면 이어서 연다. 끊긴 것을 알리는 띠는 components/Offline.tsx
  experimental: { useOffline: true },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: POLICY }] : []),
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
      ],
    },
    // 이름이 바뀌지 않는 그림 — 하루는 다시 묻지 않는다
    { source: "/kraft.webp", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
  ],
};
export default config;
