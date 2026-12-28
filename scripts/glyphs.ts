// 이 사이트가 쓰는 글자를 모은다. 글꼴을 추리는 쪽(fonts.ts)과 빠진 글자가 없는지 보는 시험이 같이 쓴다.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { BIG } from "../lib/big.ts";

export const ROOT = path.resolve(import.meta.dirname, "..");
/** AI 의 말을 알아보는 규칙이라 화면에 나오지 않는 파일 */
export const isRuleFile = (file: string): boolean => /lib[\\/]daman[\\/](notes|pick|who|topics|text|match|back)\.ts$/.test(file);

const walk = async (dir: string): Promise<string[]> => {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const file = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(file)));
    else out.push(file);
  }
  return out;
};

const sorted = (text: Iterable<string>): string => [...new Set(text)].filter((c) => c > "~").sort().join("");

/** 설명글을 걷는다 — 화면에 나오지 않는다 */
export const bare = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");

/** 본문 글꼴에 있어야 할 글자(영문 · 숫자 밖) */
export const bodyChars = async (): Promise<string> => {
  const files = [
    ...(await walk(path.join(ROOT, "app"))),
    ...(await walk(path.join(ROOT, "components"))),
    ...(await walk(path.join(ROOT, "lib"))),
    ...["data", "fixtures/data"].flatMap((d) => ["boxes.json", "kinds.json", "asked.json", "told.json", "facts.json"].map((f) => path.join(ROOT, d, f))),
  ].filter((f) => /\.(tsx?|json)$/.test(f) && !isRuleFile(f));
  const texts = await Promise.all(files.map(async (f) => bare(await readFile(f, "utf8").catch(() => ""))));
  // 갈래 이름은 규칙 파일에 있지만 화면에 나온다
  const { TOPICS } = await import("../lib/daman/topics.ts");
  return sorted(texts.join("") + Object.values(TOPICS).map((t) => t.label).join(""));
};

/** 큰 글씨 글꼴에 있어야 할 글자 */
export const bigChars = (): string => sorted(Object.values(BIG).join(""));
