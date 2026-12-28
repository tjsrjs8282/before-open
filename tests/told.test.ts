import { describe, expect, it } from "vitest";
import { againOf, forgotOf } from "@/lib/daman/again";
import { merge } from "@/lib/daman/merge";
import { RULES, type WeekAnswer, type WeekFile, type WeekNote } from "@/lib/daman/week";
import { store } from "@/lib/store";

const Q = "home-vacuums-best-robot-vacuum";
const but = (quote: string, topic: WeekNote["topic"] = "perform"): WeekNote => ({ on: "r10", kind: "but", topic, quote, weight: 3 });
const say = (notes: WeekNote[], over: Partial<WeekAnswer> = {}): WeekAnswer => ({ ai: "claude", named: ["r10"], notes, ...over });
const week = (day: string, answers: WeekAnswer[], slug = Q, name = "견본전자 R10"): WeekFile => ({ week: day, questions: [{ slug, text: "로봇청소기 추천해 줘", names: { r10: name }, answers, rules: RULES }] });
const pair = (before: WeekNote, after: WeekNote[]) => againOf([week("2026-12-13", [say([before])]), week("2026-12-20", [say(after)])]);

describe("사라졌다고 하기 전에", () => {
  it("말만 바꿔 다시 한 것은 사라진 것이 아니다", () => {
    // 눈으로 읽어 보니 사라진 줄 알았던 것들
    for (const [before, after] of [
      ["크기와 가격이 부담될 수 있습니다.", "크고 비쌀 수 있어요."],
      ["전면 조명이 없어 어두운 곳에서는 찾기 어렵습니다.", "앞 조명이 빠져 밤에는 불편합니다."],
      ["물통이 작아 자주 채워야 합니다.", "물통 용량은 아쉽습니다."],
    ] as const) expect(pair(but(before), [but(after)]).gone, `${before} → ${after}`).toBe(0);
  });

  it("그 말을 하지 않았으면 사라진 것이다", () => {
    expect(pair(but("물통이 작아 자주 채워야 합니다."), [])).toEqual({ cases: 1, again: 0, gone: 1 });
    expect(pair(but("물통이 작아 자주 채워야 합니다."), [but("앱 연결이 끊깁니다.", "app")])).toEqual({ cases: 1, again: 0, gone: 1 });
    // 낱말 하나만 겹쳐도('자주') 사라졌다고 하지 않는다
    expect(pair(but("물통이 작아 자주 채워야 합니다."), [but("앱 연결이 자주 끊깁니다.", "app")])).toEqual({ cases: 1, again: 0, gone: 0 });
  });

  it("보기는 새것부터, 물건도 AI도 겹치지 않게 고르고, 바뀌는 것인 값은 고르지 않는다", () => {
    const lost = (slug: string, ai: WeekAnswer["ai"], note: WeekNote, name: string): WeekFile[] => [week("2026-12-13", [say([note], { ai })], slug, name), week("2026-12-20", [say([], { ai })], slug, name)];
    const files = [
      ...lost(Q, "claude", but("물통이 작아서 자주 채워야 합니다."), "견본전자 R10"),
      ...lost("home-furniture-best-office-chair", "claude", but("오래 앉으면 허벅지가 눌립니다."), "예시하우스 T80"),
      ...lost("electronics-tvs-best-general-3", "gemini", but("초기 가격이 꽤 높은 편입니다.", "price"), "가나다 뷰 27Q"),
    ];
    // 같은 주의 질문들을 한 파일로 모은다
    const byWeek = ["2026-12-13", "2026-12-20"].map((day) => ({ week: day, questions: files.filter((f) => f.week === day).flatMap((f) => f.questions) }));
    const got = forgotOf(byWeek, 3);
    expect(got.map((f) => [f.ai, f.week, f.next])).toEqual([["claude", "2026-12-13", "2026-12-20"]]);
  });
});

describe("돌려보내는 이야기를 꺼낸 답", () => {
  it("몇 번째 답인지와 그 문장을 적어, 센 수와 그림과 목록이 어긋나지 않는다", () => {
    const { facts, told } = merge([
      week("2026-12-20", [
        say([]),
        say([], { ai: "gemini", back: [{ about: "back", quote: "반품 조건을 확인하세요." }, { about: "trial", quote: "100일 체험 기간을 줍니다." }] }),
        say([], { ai: "chatgpt", back: [{ about: "open", quote: "상자를 버리지 마세요." }] }),
      ]),
    ]);
    // 며칠인지 적은 문장이 있으면 그 문장을 보여 준다. 포장 이야기만 한 답은 세지 않는다
    expect(told).toEqual([{ n: 1, ai: "gemini", week: "2026-12-20", q: Q, quote: "100일 체험 기간을 줍니다.", days: true }]);
    expect(facts.back).toEqual({ answers: 3, said: 1, days: 1, seven: 0 });
  });

  it("담아 둔 자료에서도 셋이 같다", () => {
    const { facts, told } = store();
    expect(told.length).toBe(facts.back.said);
    expect(told.filter((t) => t.days).length).toBe(facts.back.days);
    expect(new Set(told.map((t) => t.n)).size).toBe(told.length);
    for (const t of told) {
      expect(t.n).toBeLessThan(facts.back.answers);
      expect(t.quote.length).toBeLessThanOrEqual(154);
    }
  });
});
