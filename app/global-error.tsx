"use client";

// 바깥 틀까지 멈췄을 때 — 틀이 없으니 이 파일이 문서를 처음부터 세운다.

import { Broken } from "@/components/Broken";
import { SITE } from "@/lib/site";
import { fontVars } from "./fonts";
import "./globals.css";

const AllBroken = ({ retry }: { error: unknown; retry: () => void }) => (
  <html lang="ko" className={fontVars}>
    <body>
      <title>{SITE.name}</title>
      <Broken onAgain={retry} />
    </body>
  </html>
);
export default AllBroken;
