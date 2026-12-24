// 글꼴에서 이 사이트가 실제로 쓰는 글자만 추려 app/fonts 에 둔다. 한글 글꼴을 통째로 싣지 않으려고 한다.
//   npm run fonts   (npm run data 가 끝에 저절로 부른다)
// 글꼴: 가석 원 · Gothic A1 · 나눔고딕코딩 — 모두 SIL Open Font License 1.1 (@fontsource 꾸러미)

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import subsetFont from "subset-font";
import { bigChars, bodyChars, ROOT } from "./glyphs.ts";

const OUT = path.join(ROOT, "app/fonts");
const latin = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
const body = await bodyChars();
const big = bigChars();

const from = (pack: string, file: string) => path.join(ROOT, "node_modules/@fontsource", pack, "files", file);
const make = async (name: string, source: string, text: string, format: "woff2" | "woff" = "woff2") => {
  const font = await subsetFont(await readFile(source), text, { targetFormat: format });
  await writeFile(path.join(OUT, `${name}.${format}`), font);
  console.log(`${name.padEnd(18)} ${String(text.length).padStart(5)}자 ${(font.length / 1024).toFixed(0).padStart(5)}KB`);
};

await mkdir(OUT, { recursive: true });
await Promise.all([
  make("big-ko", from("gasoek-one", "gasoek-one-korean-400-normal.woff"), big),
  make("big-latin", from("gasoek-one", "gasoek-one-latin-400-normal.woff"), "0123456789,.!?·%+-()"),
  make("body-ko-600", from("gothic-a1", "gothic-a1-korean-600-normal.woff"), body),
  make("body-ko-800", from("gothic-a1", "gothic-a1-korean-800-normal.woff"), body),
  make("body-latin-600", from("gothic-a1", "gothic-a1-latin-600-normal.woff"), latin + body),
  make("body-latin-800", from("gothic-a1", "gothic-a1-latin-800-normal.woff"), latin + body),
  // 공유 그림을 그리는 쪽은 woff2 를 읽지 못한다
  make("big-ko", from("gasoek-one", "gasoek-one-korean-400-normal.woff"), big, "woff"),
  make("big-latin", from("gasoek-one", "gasoek-one-latin-400-normal.woff"), "0123456789,.!?·%+-()", "woff"),
  make("body-ko-800", from("gothic-a1", "gothic-a1-korean-800-normal.woff"), body, "woff"),
  make("body-latin-800", from("gothic-a1", "gothic-a1-latin-800-normal.woff"), latin + body, "woff"),
  make("code-latin-700", from("nanum-gothic-coding", "nanum-gothic-coding-latin-700-normal.woff"), latin),
]);
await writeFile(path.join(OUT, "glyphs.txt"), `${big}\n${body}\n`, "utf8");

// 글꼴을 나눠 주는 곳에는 저작권 표시와 라이선스 전문이 함께 있어야 한다
const packs = [["가석 원 (Gasoek One)", "gasoek-one"], ["Gothic A1", "gothic-a1"], ["나눔고딕코딩 (Nanum Gothic Coding)", "nanum-gothic-coding"]] as const;
const licenses = await Promise.all(packs.map(async ([, pack]) => (await readFile(path.join(ROOT, "node_modules/@fontsource", pack, "LICENSE"), "utf8")).replace(/\r/g, "")));
const notices = packs.map(([name], i) => `${name}\n${licenses[i]!.split("\n")[0]!.split(/\s+\S+\.ttf:/)[0]!.trim()}\n`);
const terms = licenses[0]!.slice(licenses[0]!.indexOf("SIL OPEN FONT LICENSE"));
await writeFile(path.join(OUT, "OFL.txt"), `이 폴더의 글꼴은 아래 글꼴에서 이 사이트가 쓰는 글자만 추린 것입니다.\nThe fonts in this folder are subsets of the fonts below.\n\n${notices.join("\n")}\n${terms.trimEnd()}\n`, "utf8");
