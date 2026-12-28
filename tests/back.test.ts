import { describe, expect, it } from "vitest";
import { againOf } from "@/lib/daman/again";
import { readBack, tellsDays, tellsOpening, tellsSeven } from "@/lib/daman/back";
import { merge } from "@/lib/daman/merge";
import { readQuestion, RULES, type WeekAnswer, type WeekFile } from "@/lib/daman/week";
import { planSync } from "@/lib/genrank/plan";
import type { QuestionResults } from "@/lib/genrank/types";

const about = (text: string) => readBack(text).map((b) => b.about);

describe("돌려보내는 이야기 건지기", () => {
  it("반품 · 환불 · 교환 · 써 보는 기간 · 포장을 넓게 건진다", () => {
    expect(about("배송비와 반품 조건을 확인하세요.")).toEqual(["back"]);
    expect(about("구매 전에는 교환 가능 기간도 보세요. 초기 불량 교환이 번거롭습니다.")).toEqual(["back", "back"]);
    expect(about("- 100일 무료 체험을 주는 곳도 있습니다.\n- 수면 체험 기간이 긴 곳을 고르세요.")).toEqual(["trial", "trial"]);
    expect(about("개봉하면 값이 떨어집니다. 상자를 버리지 마세요.")).toEqual(["open", "open"]);
    expect(about("| 제품 | 참고할 점 |\n|---|---|\n| 견본 A | 환불은 판매처에 물어보세요 |")).toEqual(["back"]);
  });

  it("부품을 갈아 끼우는 교환은 세지 않는다", () => {
    for (const text of ["축 교환 가능 여부를 확인하세요.", "필터 교환 비용이 듭니다.", "렌즈 교환이 되지 않습니다.", "배터리를 교환 가능 기간 안에 갈아야 합니다.", "소음이 큽니다.", "뜯어지기 쉬운 재질입니다."]) expect(about(text), text).toEqual([]);
  });

  it("며칠 안인지까지 적은 것과 법이 정한 7일을 적은 것을 가른다", () => {
    const of = (text: string) => readBack(text).map((b) => [tellsDays(b), tellsSeven(b), tellsOpening(b)]);
    expect(of("반품 기간을 꼭 확인하세요.")).toEqual([[false, false, false]]);
    expect(of("일부는 365일 체험 기간을 줍니다.")).toEqual([[true, false, false]]);
    expect(of("받은 날부터 7일 안에는 반품할 수 있습니다.")).toEqual([[true, true, false]]);
    expect(of("일주일 안이면 개봉한 뒤에도 환불됩니다.")).toEqual([[true, true, true]]);
    // 17일은 7일이 아니고, 햇수는 돌려보내는 날이 아니다
    expect(of("17일 안에 반품하면 됩니다.")).toEqual([[true, false, false]]);
    expect(of("1주년 기념으로 반품 배송비가 없습니다.")).toEqual([[false, false, false]]);
  });

  it("긴 문장은 그 말의 앞뒤만 글자 그대로 남긴다", () => {
    const long = `${"아주 긴 설명이 이어지고 ".repeat(12)}반품 조건은 판매처마다 다르며 ${"다시 설명이 이어지고 ".repeat(12)}끝납니다.`;
    const [got] = readBack(long);
    expect(got!.quote.length).toBeLessThanOrEqual(154);
    expect(got!.quote).toMatch(/^… .*반품 조건은 판매처마다 다르며.* …$/);
    expect(long).toContain(got!.quote.replace(/^… | …$/g, ""));
  });
});

const Q = "home-vacuums-best-robot-vacuum";
const names = { r10: "견본전자 R10" };
const but = (quote: string, topic: WeekAnswer["notes"][number]["topic"]): WeekAnswer["notes"][number] => ({ on: "r10", kind: "but", topic, quote, weight: 3 });
const say = (over: Partial<WeekAnswer> = {}): WeekAnswer => ({ ai: "claude", named: ["r10"], notes: [], ...over });
const week = (day: string, answers: WeekAnswer[], rules?: number): WeekFile => ({ week: day, questions: [{ slug: Q, text: "로봇청소기 추천해 줘", names, answers, ...(rules && { rules }) }] });

describe("지난주의 '다만' 을 이번 주에도 말했나", () => {
  const first = week("2026-12-13", [say({ notes: [but("소음이 큽니다.", "noise"), but("카펫 흡입은 약합니다.", "perform"), but("가격이 높습니다.", "price")] })]);

  it("또렷이 다시 말한 것, 비슷하게 건드린 것, 사라진 것을 가른다", () => {
    expect(againOf([first, week("2026-12-20", [say({ notes: [but("소음이 있는 편입니다.", "noise")], near: { r10: ["price"] } })])])).toEqual({ cases: 3, again: 1, gone: 1 });
  });

  it("다시 권하지 않았거나, 다른 AI 이거나, 이레 뒤가 아니면 견주지 않는다", () => {
    const none = { cases: 0, again: 0, gone: 0 };
    expect(againOf([first, week("2026-12-20", [say({ named: [] })])])).toEqual(none);
    expect(againOf([first, week("2026-12-20", [say({ ai: "gemini" })])])).toEqual(none);
    expect(againOf([first, week("2026-12-27", [say()])])).toEqual(none);
    expect(againOf([first])).toEqual(none);
  });

  it("확인하라고 이르기만 해도 사라졌다고 하지 않고, 한 답에서 두 번 한 말은 한 번으로 친다", () => {
    const twice = week("2026-12-13", [say({ notes: [but("소음이 큽니다.", "noise"), but("밤에는 소음이 거슬립니다.", "noise")] })]);
    expect(againOf([twice, week("2026-12-20", [say({ notes: [{ kind: "check", topic: "noise", quote: "소음을 확인하세요.", weight: 1 }] })])])).toEqual({ cases: 1, again: 0, gone: 0 });
  });
});

describe("새 규칙으로 읽은 답만 센다", () => {
  const back: WeekAnswer["back"] = [{ about: "back", quote: "반품 조건을 확인하세요." }];
  it("옛 규칙으로 뽑아 둔 질문은 돌려보내는 이야기를 읽지 않은 것이다", () => {
    const { facts } = merge([week("2026-12-20", [say({ back }), say({ ai: "gemini", back: [{ about: "trial", quote: "100일 체험 기간을 줍니다." }] }), say({ ai: "chatgpt", back: [{ about: "open", quote: "상자를 버리지 마세요." }] })], RULES), week("2026-12-13", [say()])]);
    expect(facts.answers).toBe(4);
    expect(facts.back).toEqual({ answers: 3, said: 2, days: 1, seven: 0 });
  });

  it("다시 받을 때도 한 번에 받는 것은 가장 새 주뿐이다", () => {
    expect(planSync(["2026-12-13"], ["a", "b"], () => false, "2026-12-20").map((s) => [s.slugs, s.bulk])).toEqual([[["a"], false], [["b"], false]]);
  });

  it("말이 답의 어디쯤에 있었는지와 뽑은 규칙을 적어 둔다", () => {
    const results = {
      question: { slug: Q, text: "로봇청소기 추천해 줘", categories: [] },
      week_start: "2026-12-20",
      models: [{ model_id: "m", name: "Claude", provider: "anthropic" }],
      responses: [{ model_id: "m", measured_at: "", status: "ok", entities: [{ slug: "r10", name: "견본전자 R10" }], response_text: "예산별로 나눠 추천해 드릴게요.\n\n1. **견본전자 R10**: 바닥을 잘 닦습니다. 물걸레를 스스로 빨고 말립니다. 다만 초기 가격이 높은 편입니다. 반품 조건도 보세요." }],
    } satisfies QuestionResults;
    const q = readQuestion(results);
    expect(q.rules).toBe(RULES);
    const [a] = q.answers;
    expect(a!.notes.find((n) => n.kind === "but")!.at).toBeGreaterThan(40);
    expect(a!.back).toEqual([{ about: "back", quote: "반품 조건도 보세요." }]);
  });
});
