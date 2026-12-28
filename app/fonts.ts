// npm run fonts 가 추려 둔 파일(app/fonts)만 읽는다. 바깥 글꼴 서버를 부르지 않는다.

import localFont from "next/font/local";

const ko = localFont({
  src: [
    { path: "./fonts/body-ko-500.woff2", weight: "500" },
    { path: "./fonts/body-ko-800.woff2", weight: "800" },
  ],
  variable: "--f-ko",
  display: "swap",
  adjustFontFallback: false,
});
const latin = localFont({
  src: [
    { path: "./fonts/body-latin-500.woff2", weight: "500" },
    { path: "./fonts/body-latin-800.woff2", weight: "800" },
  ],
  variable: "--f-latin",
  display: "swap",
  adjustFontFallback: false,
});
const big = localFont({ src: "./fonts/big-ko.woff2", weight: "400", variable: "--f-big", display: "swap", adjustFontFallback: false });
const bigLatin = localFont({ src: "./fonts/big-latin.woff2", weight: "400", variable: "--f-big-latin", display: "swap", adjustFontFallback: false });
const code = localFont({ src: "./fonts/code-latin-700.woff2", weight: "700", variable: "--f-code", display: "swap", preload: false, adjustFontFallback: false });

export const fontVars = [ko, latin, big, bigLatin, code].map((f) => f.variable).join(" ");
