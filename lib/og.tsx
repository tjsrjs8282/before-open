// 공유 그림 — 상자 겉면 한 장. 스티커 한 장과 송장만 크게.
// 골판지 결과 그림자는 그리는 데 오래 걸려 한 번만 그려 두고, 제품마다 글자만 얹는다. 결이 있는 그림이라 JPEG 가 PNG 의 5분의 1이다.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { CSSProperties, ReactElement, ReactNode } from "react";
import sharp from "sharp";
import { BIG } from "./big";
import { fitSize } from "./fit";
import type { Face } from "./page-data";
import { bandText, sourceText } from "./words";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/jpeg";

const file = (name: string) => readFile(join(process.cwd(), "app/fonts", name));
const loadFonts = async () =>
  Promise.all(
    [
      ["Big", "big-ko.woff"],
      ["BigLatin", "big-latin.woff"],
      ["Body", "body-ko-800.woff"],
      ["BodyLatin", "body-latin-800.woff"],
    ].map(async ([name, path]) => ({ name: name!, data: await file(path!), weight: 400 as const })),
  );
let fonts: ReturnType<typeof loadFonts> | null = null;
const draw = async (el: ReactElement): Promise<Buffer> => Buffer.from(await new ImageResponse(el, { ...OG_SIZE, fonts: await (fonts ??= loadFonts()) }).arrayBuffer());

/** 스티커와 송장이 놓이는 자리 — 바탕과 글자가 같은 자리를 쓴다 */
const STICKER: CSSProperties = { position: "absolute", left: 446, top: 40, width: 706, height: 480, display: "flex", padding: 11, transform: "rotate(2deg)" };
const BILL: CSSProperties = { position: "absolute", left: 48, top: 344, width: 414, height: 176, display: "flex", flexDirection: "column", transform: "rotate(-1.5deg)" };
const BAND = 78;
const NAME = 122;

const Sheet = ({ children }: { children: ReactNode }) => (
  <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "BodyLatin, Body", color: "#17130f" }}>{children}</div>
);

const drawBase = async (): Promise<Buffer> => {
  const kraft = `data:image/jpeg;base64,${(await file("kraft-og.jpg")).toString("base64")}`;
  return draw(
    <Sheet>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={kraft} alt="" width={1200} height={630} style={{ position: "absolute", left: 0, top: 0 }} />
      <div style={{ position: "absolute", left: 56, top: 44, display: "flex", fontFamily: "BigLatin, Big", fontSize: 58, color: "#2b1d12" }}>{BIG.name}</div>
      <div style={{ ...STICKER, background: "#ffce1b", borderRadius: 34, boxShadow: "0 14px 26px rgba(60,35,10,.45)" }}>
        {/* 검은 판 한 장 위에 노란 판 — 테두리와 띠를 따로 그리면 기울였을 때 사이에 실금이 보인다 */}
        <div style={{ display: "flex", flex: 1, background: "#17130f", borderRadius: 25, padding: `${BAND}px 6px 6px` }}>
          <div style={{ display: "flex", flex: 1, background: "#ffce1b", borderRadius: "0 0 19px 19px" }} />
        </div>
        {/* 들린 모서리 */}
        <svg width="132" height="112" viewBox="0 0 132 112" style={{ position: "absolute", right: -1, bottom: -1 }}>
          <defs>
            <linearGradient id="curl" x1="1" y1="0.9" x2="0.25" y2="0.15">
              <stop offset="0.3" stopColor="#8f7650" />
              <stop offset="0.46" stopColor="#ffffff" />
              <stop offset="0.66" stopColor="#d9cfba" />
              <stop offset="1" stopColor="#f4eee0" />
            </linearGradient>
          </defs>
          <path d="M134 0v114H46z" fill="#c69d68" />
          <path d="M132 0 46 112C34 84 26 62 34 48 42 34 86 20 132 0z" fill="url(#curl)" />
        </svg>
      </div>
      <div style={{ ...BILL, background: "#fbfaf5", border: "3px solid #17130f", boxShadow: "0 6px 14px rgba(60,35,10,.4)" }}>
        <div style={{ display: "flex", height: NAME - 3, borderBottom: "3px solid #17130f" }} />
      </div>
      <div style={{ position: "absolute", left: 0, bottom: 0, width: 1200, height: 44, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 48, background: "#a87234", color: "#fffaf0", fontSize: 22, letterSpacing: "-0.02em" }}>출처: GenRank.com</div>
    </Sheet>,
  );
};
let base: Promise<Buffer> | null = null;

/** 낱말째 놓는다 — 그림을 그리는 쪽이 마침표만 다음 줄로 넘기는 일을 막는다. 섭씨 기호는 글꼴에 없어 두 글자로 풀어 그린다 */
const words = (text: string) =>
  text.replaceAll("℃", "°C").split(" ").map((w, i) => (
    <span key={i} style={{ marginRight: "0.26em" }}>
      {w}
    </span>
  ));

interface Card extends Face {
  /** 송장에 적을 이름 */
  name: string;
  /** 송장 둘째 줄 */
  line: string;
}

export const ogImage = async ({ name, line, seen, ai, picked }: Card): Promise<Response> => {
  const { lead } = seen.daman;
  const quote = `“${lead.cut ? "… " : ""}${lead.quote}”`;
  const text = await draw(
    <Sheet>
      <div style={STICKER}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: BAND, color: "#ffce1b", fontSize: 35, letterSpacing: "-0.04em" }}>{bandText(seen, ai, picked)}</div>
          <div style={{ display: "flex", padding: "24px 46px 0", fontFamily: "BigLatin, Big", fontSize: 114, lineHeight: 1 }}>{BIG.but}</div>
          <div style={{ display: "flex", flex: 1, flexWrap: "wrap", alignContent: "center", padding: "14px 66px 0 46px", fontSize: fitSize(quote, { width: 560, height: 158, line: 1.3, max: 50, min: 24 }), lineHeight: 1.3, letterSpacing: "-0.04em" }}>{words(quote)}</div>
          <div style={{ display: "flex", padding: "0 46px 30px", fontSize: 25, letterSpacing: "-0.03em" }}>{sourceText(lead.ai, lead.week)}</div>
        </div>
      </div>
      <div style={BILL}>
        <div style={{ display: "flex", flexWrap: "wrap", alignContent: "center", height: NAME, padding: "3px 25px 0", fontSize: fitSize(name, { width: 352, height: 104, line: 1.22, max: 42, min: 24 }), lineHeight: 1.22, letterSpacing: "-0.04em" }}>{words(name)}</div>
        <div style={{ display: "flex", alignItems: "center", height: 176 - NAME, padding: "0 25px", fontSize: 25, letterSpacing: "-0.04em" }}>{line}</div>
      </div>
    </Sheet>,
  );
  const jpeg = await sharp(await (base ??= drawBase()))
    .composite([{ input: text }])
    .jpeg({ quality: 78 })
    .toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": OG_TYPE } });
};
