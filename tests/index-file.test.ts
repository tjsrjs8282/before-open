import { describe, expect, it } from "vitest";
import { isStale } from "@/lib/dates";
import { type IndexFile, narrow } from "@/lib/index-file";

const file: IndexFile = {
  week: "2026-12-20",
  goods: [
    { key: "robot-vacuum", name: "로봇청소기", group: "clean" },
    { key: "earphones", name: "무선 이어폰", group: "sound" },
  ],
  boxes: [
    { s: "a", n: "견본전자 클린봇 R10 Ultra", g: "robot-vacuum", f: [] },
    { s: "b", n: "모형기술 이어 X5 Pro", g: "earphones", f: [] },
  ],
};
const found = (typed: string) => narrow(file, typed).map((b) => b.s);

describe("이름으로 좁히기", () => {
  it("띄어쓰기와 대소문자를 가리지 않는다", () => {
    expect(found("r10ultra")).toEqual(["a"]);
    expect(found("클린 봇")).toEqual(["a"]);
    expect(found("x5 PRO")).toEqual(["b"]);
  });
  it("물건 이름으로도 찾는다", () => {
    expect(found("이어폰")).toEqual(["b"]);
    expect(found("로봇 청소기")).toEqual(["a"]);
  });
  it("비면 모두, 없으면 아무것도", () => {
    expect(found("  ")).toEqual(["a", "b"]);
    expect(found("냉장고")).toEqual([]);
  });
});

describe("자료가 오래됐나", () => {
  it("다음 주를 재고 받아 올 때까지 이틀은 기다린다", () => {
    expect(isStale("2026-12-20", "2026-12-27")).toBe(false);
    expect(isStale("2026-12-20", "2026-12-29")).toBe(false);
    expect(isStale("2026-12-20", "2026-12-30")).toBe(true);
  });
});
