import { describe, expect, it } from "vitest";
import { askedOf, lineOf } from "@/lib/daman/asked";
import { RULES, type WeekAnswer, type WeekFile } from "@/lib/daman/week";

const VACUUM = "home-vacuums-best-robot-vacuum";
const STICK = "home-vacuums-best-cordless-stick";
const names = { r10: "견본전자 R10", x5: "보기가전 X5", brand: "견본전자" };
const says = (ai: WeekAnswer["ai"], named: string[]): WeekAnswer => ({ ai, named, notes: [] });
const week = (day: string, questions: [string, WeekAnswer[]][]): WeekFile => ({ week: day, rules: RULES, questions: questions.map(([slug, answers]) => ({ slug, text: `${slug} 추천해 줘`, names, answers })) });

describe("질문마다 무엇을 권했나", () => {
  const asked = askedOf([
    week("2026-12-13", [
      [VACUUM, [says("chatgpt", ["x5"])]],
      [STICK, [says("claude", ["x5"])]],
    ]),
    week("2026-12-20", [
      [VACUUM, [says("gemini", ["x5", "r10", "x5"]), says("chatgpt", ["r10", "brand"])]],
      [STICK, []],
    ]),
  ]);
  const vacuum = asked.find((q) => q.slug === VACUUM)!;

  it("가장 새로 잰 주의 답만, 답에 나온 차례대로 담는다", () => {
    expect(vacuum.week).toBe("2026-12-20");
    expect(vacuum.goods).toBe("robot-vacuum");
    expect(vacuum.answers).toEqual([
      { ai: "chatgpt", named: ["r10"] },
      { ai: "gemini", named: ["x5", "r10"] },
    ]);
  });

  it("브랜드 이름뿐인 것은 싣지 않는다", () => {
    expect(Object.keys(vacuum.names).sort()).toEqual(["r10", "x5"]);
  });

  it("그 주에 답이 없던 질문은 답이 있던 가장 가까운 주를 쓴다", () => {
    expect(asked.find((q) => q.slug === STICK)).toMatchObject({ week: "2026-12-13", answers: [{ ai: "claude", named: ["x5"] }] });
  });

  it("설명에 권한 제품 이름을 적어, 수가 같은 질문끼리도 다르다", () => {
    const named = (names: Record<string, string>) => lineOf({ ...vacuum, names }, "로봇청소기");
    expect(named({ r10: "견본전자 R10", x5: "보기가전 X5" })).toMatch(/^이렇게 묻고 산 로봇청소기가 왔다면, AI들이 권한 견본전자 R10, 보기가전 X5 2개 가운데 온 것을 고르세요\./);
    expect(named({ r10: "견본전자 R10", x5: "보기가전 X5", z1: "시험가전 Z1" })).toContain("견본전자 R10, 보기가전 X5 등 3개 가운데");
    expect(named({ r10: "견본전자 R10" })).not.toBe(named({ x5: "보기가전 X5" }));
  });

  it("다루지 않는 질문은 싣지 않는다", () => {
    expect(askedOf([week("2026-12-20", [["no-such-question", [says("claude", ["x5"])]]])])).toEqual([]);
  });
});
