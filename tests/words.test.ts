import { describe, expect, it } from "vitest";
import type { Daman, Quiet, Seen } from "@/lib/daman/box";
import { calendar, foldLine } from "@/lib/ics";
import { dropSaved, parseSaved, putSaved, type SavedBox } from "@/lib/saved";
import { alsoText, bandText, inTen, isBlank, josa, outText, pastText, pickedText, quietText, returnLetter } from "@/lib/words";

const daman: Daman = { id: "noise", topic: "noise", lead: { ai: "gemini", week: "2026-12-20", q: "q", quote: "소음이 큽니다." }, others: [], said: { gemini: ["2026-12-20"] }, first: "2026-12-20" };
const seen = (heard: Seen["heard"], said = 0, missed = 0): Seen => ({ daman, heard, said, missed });

describe("문장", () => {
  it("몇 번꼴인지 말로 적는다", () => {
    expect([1, 4, 7, 9].map(inTen)).toEqual(["열 번에 한 번꼴", "열 번에 네 번꼴", "열 번에 일곱 번꼴", "열 번에 아홉 번꼴"]);
    expect([inTen(0), inTen(10)]).toEqual(["열 번에 한 번도 안 되는 꼴", "거의 매번"]);
  });

  it("띠에는 물어본 AI 가 그 말을 했는지만 적는다", () => {
    expect(bandText(seen("never"), "chatgpt", 3)).toBe("ChatGPT가 3번 권하면서 안 한 말");
    expect(bandText(seen("never"), "naver-briefing", 1)).toBe("네이버 AI 브리핑이 권하면서 안 한 말");
    expect(bandText(seen("sometimes", 1, 3), "claude", 4)).toBe("Claude가 4번 권하면서 3번은 안 한 말");
    // 네 번 권하면서 한 번은 말했고 한 번은 비슷한 말을 했을 수 있다 — 안 한 것이 확실한 것만 센다
    expect(bandText(seen("sometimes", 1, 2), "claude", 4)).toBe("Claude가 4번 권하면서 2번은 안 한 말");
    expect(bandText(seen("never"), null, 0)).toBe("Gemini만 한 말");
    expect(bandText({ ...seen("never"), daman: { ...daman, said: { gemini: ["2026-12-20"], claude: ["2026-12-20"] } } }, "chatgpt", 0)).toBe("2곳이 한 말");
  });

  it("또렷하게 뽑지 못한 답만 있으면 '비슷하게 한 말' 이라고 적는다", () => {
    expect(alsoText(seen("always", 2), "claude")).toBe("Claude도 한 말");
    expect(alsoText(seen("always", 0), "naver-tab")).toBe("네이버 AI탭도 비슷하게 한 말");
  });

  it("GenRank.com 에 펴져 있지 않은 주의 말에는 원문이라고 적지 않는다", () => {
    expect(outText("2026-12-20", "2026-12-20").text).toBe("원문");
    expect(outText("2026-12-13", "2026-12-20")).toEqual({ text: "그 질문", label: "GenRank.com의 그 질문 보기. 12월 20일에 잰 답이 있습니다" });
    expect(pastText(["2026-12-20", "2026-12-20"], "2026-12-20")).toBe("");
    expect(pastText(["2026-12-20", "2026-12-13"], "2026-12-20")).toBe("GenRank.com에는 12월 20일에 잰 답만 펴져 있어, 그 전에 한 말은 보이지 않을 수 있습니다.");
  });

  it("누가 몇 번 권했나", () => {
    expect(pickedText({ ais: ["chatgpt"], times: 4, silent: 4 })).toBe("ChatGPT가 4번");
    expect(pickedText({ ais: ["chatgpt", "claude", "gemini"], times: 12, silent: 0 })).toBe("3곳이 12번");
  });

  it("한마디도 없던 것과 또렷한 말을 찾지 못한 것을 나눠 적는다", () => {
    const quiet = (silent: number): Quiet => ({ ais: ["chatgpt", "gemini"], times: 5, silent });
    expect([5, 3, 0].map((n) => isBlank(quiet(n)))).toEqual([true, false, false]);
    expect(quietText(quiet(5))).toBe("2곳이 5번 권하면서 ‘다만’을 한 번도 적지 않았습니다.");
    expect(quietText(quiet(3))).toBe("2곳이 5번 권했는데, 또렷한 ‘다만’은 찾지 못했습니다. 그 가운데 적어도 3번은 한마디도 없었습니다.");
    expect(quietText(quiet(0))).toBe("2곳이 5번 권했는데, 또렷한 ‘다만’은 찾지 못했습니다.");
  });

  it("조사", () => {
    expect(josa("로봇청소기", "을", "를")).toBe("로봇청소기를");
    expect(josa("이어폰", "을", "를")).toBe("이어폰을");
    expect(josa("스톰 V7", "을", "를")).toBe("스톰 V7을");
    expect(josa("이어 X5 Pro", "을", "를")).toBe("이어 X5 Pro를");
    expect(josa("북 14 Air", "을", "를")).toBe("북 14 Air을");
  });

  it("반품 글에는 받은 날을 모르면 날짜를 지어 넣지 않는다", () => {
    expect(returnLetter("견본전자 R10", "2026-12-24")).toMatch(/^12월 24일에 받은 견본전자 R10 반품을/);
    expect(returnLetter("견본전자 R10", null)).toMatch(/^견본전자 R10 반품을/);
  });
});

describe("달력 파일", () => {
  const file = calendar([{ uid: "a@x", day: "2026-12-30", title: "반품 마감이 내일입니다; 확인, 하세요", note: "첫 줄\n둘째 줄", url: "https://example.com/b/1" }], "20261224T000000Z");

  it("하루 종일 일정이고 쉼표 · 줄바꿈을 바르게 적는다", () => {
    expect(file).toContain("DTSTART;VALUE=DATE:20261230\r\nDTEND;VALUE=DATE:20261231");
    const joined = file.replace(/\r\n /g, "");
    expect(joined).toContain("SUMMARY:반품 마감이 내일입니다\\; 확인\\, 하세요");
    expect(joined).toContain("DESCRIPTION:첫 줄\\n둘째 줄\\nhttps://example.com/b/1");
  });

  it("한 줄이 75바이트를 넘지 않고, 이으면 원래 글이다", () => {
    const long = `SUMMARY:${"가나다라마바사".repeat(12)}`;
    const folded = foldLine(long);
    for (const line of folded.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, "")).toBe(long);
  });
});

describe("내 상자", () => {
  const box = (slug: string): SavedBox => ({ slug, name: slug, ai: "claude", day: "2026-12-24", week: "2026-12-20", decided: null });

  it("같은 제품은 한 번만, 새것이 앞", () => {
    const list = putSaved(putSaved(putSaved([], box("a")), box("b")), { ...box("a"), decided: "keep" });
    expect(list.map((b) => [b.slug, b.decided])).toEqual([["a", "keep"], ["b", null]]);
    expect(dropSaved(list, "a").map((b) => b.slug)).toEqual(["b"]);
  });

  it("망가진 값은 버리고 읽을 수 있는 것만 남긴다", () => {
    expect(parseSaved("{")).toEqual([]);
    expect(parseSaved('{"a":1}')).toEqual([]);
    expect(parseSaved(JSON.stringify([box("a"), { slug: 3 }, { ...box("c"), ai: "x", day: "어제" }]))).toEqual([box("a"), { ...box("c"), ai: null, day: null }]);
  });
});
