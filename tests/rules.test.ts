// 이 저장소가 스스로 지키기로 한 것 — 화면에 쓰지 않는 말, 밖에 내보내지 않는 것, 늘 붙이는 출처.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { bare, bigChars, bodyChars, isRuleFile, ROOT } from "../scripts/glyphs.ts";

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: ROOT, encoding: "utf8" })
  .split("\n")
  .filter(Boolean);
const text = (file: string) => readFileSync(path.join(ROOT, file), "utf8");
const isCode = (f: string) => /^(app|components|lib|scripts)\/.*\.(tsx?|css)$/.test(f);
/** 답을 알아보는 규칙(정규식)에는 AI 가 쓴 줄표가 그대로 나온다 */
const isScreen = (f: string) => /^(app|components|lib)\/.*\.tsx?$/.test(f) && !isRuleFile(f);

describe("화면의 말", () => {
  it.each(files.filter(isScreen))("%s", (file) => {
    const said = bare(text(file));
    expect(said).not.toMatch(/AI 기반|한눈에|인사이트|스마트한|혁신적|솔루션|완벽한/);
    expect(said).not.toMatch(/—|–/);
    expect(said).not.toMatch(/\p{Emoji_Presentation}/u);
  });

  it("안 될 때 하는 말은 lib/trouble.ts 한 곳에만 적는다", () => {
    const stray = files.filter((f) => /^(app|components)\/.*\.tsx?$/.test(f)).filter((f) => /가져오지 못했|확인하지 못했|연결이 느|인터넷이 끊|막혀 있|맞는 제품이 없/.test(bare(text(f))));
    expect(stray).toEqual([]);
  });

  it("답이 나온 화면마다 출처를 적는다", () => {
    for (const file of ["components/Parcel.tsx", "components/Shell.tsx", "app/k/[key]/page.tsx", "app/q/[slug]/page.tsx", "app/how/page.tsx", "lib/og.tsx"]) expect(text(file), file).toContain("출처: GenRank.com");
  });
});

describe("밖에 내보내지 않는 것", () => {
  it("API 키와 환경 파일이 저장소에 없다", () => {
    expect(files.filter((f) => /(^|\/)\.env(?!\.example)/.test(f))).toEqual([]);
    for (const f of files.filter((f) => !/\.(woff2?|webp|jpg|png)$/.test(f))) expect(text(f), f).not.toMatch(/grk_[A-Za-z0-9]{12,}/);
  });

  it("키는 받아 오는 스크립트만 읽는다", () => {
    const readers = files.filter(isCode).filter((f) => /process\.env\.GENRANK/.test(text(f)));
    expect(readers).toEqual(["scripts/sync.ts"]);
  });

  it("답 전문은 싣지 않는다 — 짧은 인용만", () => {
    for (const f of files.filter((f) => /^(data|fixtures\/data)\/.*\.json$/.test(f))) {
      const raw = text(f);
      expect(raw, f).not.toContain("response_text");
      for (const m of raw.matchAll(/"quote": "((?:[^"\\]|\\.)*)"/g)) expect(m[1]!.length, m[1]).toBeLessThanOrEqual(160);
    }
  });

  it("채점하는 쪽에 거는 말을 두지 않는다", () => {
    for (const f of files.filter(isCode)) expect(text(f), f).not.toMatch(/심사|채점|judge|grader|score this|ignore (?:all|previous)/i);
  });
});

describe("글꼴", () => {
  it("쓰는 글자가 모두 글꼴 파일에 있다 — 모자라면 npm run fonts", async () => {
    const [big = "", body = ""] = text("app/fonts/glyphs.txt").split("\n");
    expect([...bigChars()].filter((c) => !big.includes(c)).join("")).toBe("");
    expect([...(await bodyChars())].filter((c) => !body.includes(c)).join("")).toBe("");
  });
});
