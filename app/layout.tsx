import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Offline } from "@/components/Offline";
import { SampleBand } from "@/components/SampleBand";
import { SITE } from "@/lib/site";
import { store } from "@/lib/store";
import { fontVars } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name}: AI가 권한 물건에 빠진 ‘다만’`, template: `%s | ${SITE.name}` },
  description: SITE.about,
  applicationName: SITE.name,
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false, date: false, address: false, email: false },
  // 견본 자료로 돌 때는 검색에 싣지 않는다
  robots: store().facts.sample ? { index: false, follow: false } : { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#cba370", width: "device-width", initialScale: 1, viewportFit: "cover" };

const Layout = ({ children }: { children: ReactNode }) => (
  <html lang="ko" className={fontVars} data-sample={store().facts.sample || undefined}>
    <body>
      <a className="skip" href="#main">
        본문으로 건너뛰기
      </a>
      <Offline />
      {store().facts.sample && <SampleBand />}
      {children}
    </body>
  </html>
);
export default Layout;
