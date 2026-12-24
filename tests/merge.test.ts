import { describe, expect, it } from "vitest";
import { SAMPLE_WEEKS, sampleResults } from "@/fixtures/sample";
import { type Box, isNew, quietest, quietOf, viewFor } from "@/lib/daman/box";
import { isProduct, merge, QUIET_MIN } from "@/lib/daman/merge";
import { readQuestion, RULES, type WeekAnswer, type WeekFile } from "@/lib/daman/week";
import { doneWeeks, planSync } from "@/lib/genrank/plan";
import { GOODS, GROUPS, QUESTIONS } from "@/lib/goods";

const Q = "home-vacuums-best-robot-vacuum";
const but = (on: string | undefined, quote: string, topic: WeekAnswer["notes"][number]["topic"], weight = 3): WeekAnswer["notes"][number] => ({ ...(on ? { on } : {}), kind: "but", topic, quote, weight });
const week = (day: string, answers: WeekAnswer[], names: Record<string, string> = { r10: "견본전자 R10", brand: "견본전자" }): WeekFile => ({ week: day, rules: RULES, questions: [{ slug: Q, text: "로봇청소기 추천해 줘", names, answers }] });

describe("합치기", () => {
  const files = [
    week("2026-12-13", [
      { ai: "chatgpt", named: ["r10"], notes: [but("r10", "소음이 큽니다.", "noise")] },
      { ai: "claude", named: ["r10", "brand"], notes: [] },
    ]),
    week("2026-12-20", [
      { ai: "chatgpt", named: ["r10"], notes: [but("r10", "소음이 큰 편이라 밤에는 쓰기 어렵습니다.", "noise", 6), but("r10", "카펫 흡입은 약합니다.", "perform")] },
      { ai: "claude", named: ["r10"], notes: [but("r10", "가격이 높습니다.", "price")] },
      { ai: "gemini", named: ["r10"], notes: [but("r10", "모서리 청소가 부족합니다.", "perform"), but(undefined, "로봇청소기는 문턱을 넘지 못할 수 있습니다.", "fit")] },
    ]),
  ];
  const { boxes, kinds, facts } = merge(files);
  const box = boxes[0]!;

  it("같은 이야기는 한 장, 다른 이야기는 따로", () => {
    expect(box.damans.map((d) => d.id).sort()).toEqual(["noise", "perform-carpet", "perform-corner", "price"]);
    const noise = box.damans.find((d) => d.id === "noise")!;
    expect(noise.lead.quote).toBe("소음이 큰 편이라 밤에는 쓰기 어렵습니다.");
    expect(noise.said).toEqual({ chatgpt: ["2026-12-20", "2026-12-13"] });
    expect(noise.first).toBe("2026-12-13");
  });

  it("브랜드 이름뿐인 것은 상자가 되지 않는다", () => {
    expect(boxes.map((b) => b.slug)).toEqual(["r10"]);
    expect(isProduct("시몬스")).toBe(false);
    expect(isProduct("견본전자 클린봇")).toBe(true);
    expect(isProduct("X5")).toBe(true);
  });

  it("제품을 가리지 않는 말은 갈래에 둔다", () => {
    expect(kinds[0]).toMatchObject({ key: "robot-vacuum", boxes: ["r10"] });
    expect(kinds[0]!.damans.map((d) => d.lead.quote)).toEqual(["로봇청소기는 문턱을 넘지 못할 수 있습니다."]);
  });

  it("제품이 하나도 없어도 물건 전체에 붙은 말이 있으면 화면을 만든다. 말이 없으면 만들지 않는다", () => {
    const only = merge([week("2026-12-20", [{ ai: "gemini", named: ["brand"], notes: [but(undefined, "문턱을 넘지 못할 수 있습니다.", "fit")] }])]);
    expect(only.boxes).toEqual([]);
    expect(only.kinds.map((k) => k.key)).toEqual(["robot-vacuum"]);
    expect(merge([week("2026-12-20", [{ ai: "gemini", named: ["brand"], notes: [] }])]).kinds).toEqual([]);
  });

  it("여러 번 권해졌는데 말이 없던 제품은 빈 상자로 남기고, 한두 번 스친 이름은 버린다", () => {
    const named = (times: number) => merge(Array.from({ length: times }, (_, i) => week(`2026-12-${String(6 + i * 7).padStart(2, "0")}`, [{ ai: "gemini", named: ["r10"], notes: [] }])));
    expect(named(QUIET_MIN - 1)).toMatchObject({ boxes: [], kinds: [] });
    const { boxes: all, kinds: [kind] } = named(QUIET_MIN);
    expect(kind).toMatchObject({ boxes: [], quiet: ["r10"] });
    expect(quietOf(all[0]!)).toEqual({ ais: ["gemini"], times: QUIET_MIN });
    // 말이 하나라도 있으면 빈 상자가 아니다
    expect(quietOf(box)).toBeNull();
  });

  it("상자를 뜯은 뒤에 새로 나온 말은 맨 앞에 붙는다", () => {
    const seen = viewFor(box, "claude", "2026-12-13").stickers;
    expect(seen.map((x) => [x.daman.id, isNew(x.daman, "2026-12-13")])).toEqual([
      ["perform-carpet", true],
      ["perform-corner", true],
      ["price", true],
      ["noise", false],
    ]);
  });

  it("센 숫자", () => {
    // 권한 것: 13일 둘(브랜드는 빼고), 20일 셋 · 다만이 붙은 것: 넷
    expect(facts).toMatchObject({ answers: 5, picks: 5, withBut: 4, shared: 2, split: 1, weeks: ["2026-12-20", "2026-12-13"] });
    expect(facts.topics).toEqual({ all: 4, one: (2 + 1 + 1) / 3, boxes: 1 });
  });

  it("물어본 AI 에 따라 스티커가 달라진다", () => {
    const claude = viewFor(box, "claude");
    expect(claude.picked).toBe(2);
    expect(claude.stickers.map((s) => [s.daman.id, s.heard])).toEqual([
      ["noise", "never"],
      ["perform-carpet", "never"],
      ["perform-corner", "never"],
      ["price", "sometimes"],
    ]);
    // 두 번 권하면서 두 번 다 말한 것은 들은 말이다
    expect(viewFor(box, "chatgpt").heard.map((s) => s.daman.id)).toEqual(["noise"]);
    // 권한 적이 없는 AI 와 '모르겠다'는 모두 붙인다
    expect(viewFor(box, "naver-tab")).toMatchObject({ picked: 0, heard: [] });
    expect(viewFor(box, null).stickers).toHaveLength(4);
  });

  it("가장 말을 아낀 곳을 고른다", () => {
    expect(quietest(box)).toBe("claude");
    expect(quietest({ ...box, picked: {} } as Box)).toBeNull();
  });
});

describe("견본 자료 — API 꼴에서 상자까지", () => {
  const files = SAMPLE_WEEKS.map((w, i) => ({ week: w, rules: RULES, questions: sampleResults(i).map((r) => readQuestion(r)) }));
  const { boxes, facts } = merge(files);

  it("지어 넣은 '다만'을 하나도 놓치지 않고, 칭찬은 하나도 붙이지 않는다", () => {
    const quotes = boxes.flatMap((b) => b.damans.flatMap((d) => [d.lead.quote, ...d.others.map((o) => o.quote)]));
    const r10 = boxes.find((b) => b.name === "견본전자 클린봇 R10 Ultra")!;
    expect(r10.damans.map((d) => d.topic).sort()).toEqual(["care", "noise", "perform", "perform", "price", "size"]);
    for (const good of ["달걀이 미끄러지듯 떨어집니다.", "원룸은 한 번 충전으로 다 돌고도 남습니다.", "가볍고 소리가 작습니다."]) expect(quotes).not.toContain(good);
  });

  it("인용은 모두 그 AI 가 한 답의 글자 그대로다", () => {
    SAMPLE_WEEKS.forEach((w, i) => {
      for (const raw of sampleResults(i)) {
        const q = readQuestion(raw);
        for (const a of q.answers) {
          const whole = raw.responses.map((r) => r.response_text).join("\n");
          for (const n of a.notes) expect([w, whole.includes(n.quote)]).toEqual([w, true]);
        }
      }
    });
  });

  it("첫 화면에 놓을 상자는 말하지 않은 것이 둘 이상이다", () => {
    const lead = boxes.find((b) => b.slug === facts.lead!.slug)!;
    expect(viewFor(lead, facts.lead!.ai).stickers.filter((s) => s.heard === "never").length).toBeGreaterThanOrEqual(2);
  });
});

describe("받을 차례", () => {
  it("다 잰 전국 주만 새것부터", () => {
    expect(
      doneWeeks([
        { week_start: "2026-12-13", scope: "national", status: "completed" },
        { week_start: "2026-12-27", scope: "national", status: "running" },
        { week_start: "2026-12-20", scope: "regional", status: "completed" },
        { week_start: "2026-12-20", scope: "national", status: "completed" },
      ]),
    ).toEqual(["2026-12-20", "2026-12-13"]);
  });

  it("새 주는 50개씩 한 번에, 지난주는 하나씩, 있는 것은 건너뛴다", () => {
    const questions = Array.from({ length: 60 }, (_, i) => `q${i}`);
    const steps = planSync(["w2", "w1"], questions, (w, q) => w === "w2" && q === "q0");
    expect(steps.slice(0, 2).map((s) => [s.bulk, s.slugs.length, s.slugs[0]])).toEqual([
      [true, 50, "q1"],
      [true, 9, "q51"],
    ]);
    expect(steps.slice(2)).toHaveLength(60);
    expect(steps[2]).toEqual({ week: "w1", slugs: ["q0"], bulk: false });
  });
});

describe("다루는 물건", () => {
  it("질문과 이름이 겹치지 않고, 하루 몫(100) 안에서 한 주를 다 받는다", () => {
    expect(new Set(QUESTIONS).size).toBe(QUESTIONS.length);
    expect(new Set(GOODS.map((g) => g.key)).size).toBe(GOODS.length);
    expect(QUESTIONS.length).toBeLessThanOrEqual(100);
    for (const g of GOODS) expect(GROUPS).toHaveProperty(g.group);
  });
});
