import { describe, expect, it } from "vitest";
import { SAMPLE_WEEKS, sampleResults } from "@/fixtures/sample";
import { type Box, isNew, quietest, quietOf, viewFor } from "@/lib/daman/box";
import { merge, QUIET_MIN } from "@/lib/daman/merge";
import { isProduct, isThing } from "@/lib/daman/names";
import { facetOf, topicOf } from "@/lib/daman/topics";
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
    expect(["견본 시리즈", "견본 Wi-Fi 7", "견본 series", "견본 와이파이 6E 라인업"].map(isProduct)).toEqual([false, false, false, false]);
    expect(["견본 클린봇 시리즈", "견본 X5 시리즈", "견본전자 클린 라인", "견본 AX3000 Wi-Fi 6"].map(isProduct)).toEqual([true, true, true, true]);
    // 괄호 안은 설명이고, 회사 이름은 제품이 아니다
    expect(["시몬스 (침대 브랜드 1위)", "Samsung Electronics", "LG전자 코리아", "샤오미 (Xiaomi 2010)"].map(isProduct)).toEqual([false, false, false, false]);
  });

  it("앱 · 가게 · 게임 · 부품은 산 물건이 아니다", () => {
    for (const name of ["밀리의 서재", "넷플릭스", "Google Play", "쿠팡", "네이버 쇼핑", "오버워치2", "RTX 5060", "NVIDIA GeForce RTX 4070", "M4 칩", "Windows 11", "안드로이드 14"]) expect([name, isThing(name)]).toEqual([name, false]);
    for (const name of ["견본전자 M4", "구글 픽셀 10a", "Google Nest Wifi Pro", "애플워치 SE 3", "아마존 킨들 스크라이브", "Windows 노트북 견본 14"]) expect([name, isThing(name)]).toEqual([name, true]);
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
    expect(quietOf(all[0]!)).toEqual({ ais: ["gemini"], times: QUIET_MIN, silent: QUIET_MIN });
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
    // 권한 것: 13일 둘(브랜드는 빼고), 20일 셋 · 한마디도 없던 것: 13일의 Claude 하나
    expect(facts).toMatchObject({ answers: 5, picks: 5, silent: 1, weeks: ["2026-12-20", "2026-12-13"] });
    expect(facts.byAi).toEqual({ chatgpt: { picks: 2, silent: 0 }, claude: { picks: 2, silent: 1 }, gemini: { picks: 1, silent: 0 } });
    // 권한 세 곳 모두 넉 장 가운데 하나는 말했다
    expect(facts.uneven).toEqual({ boxes: 1, missed: 0 });
  });

  describe("또렷하게 뽑지 못한 말이 있으면 '하지 않았다' 고 하지 않는다", () => {
    const names = { r10: "견본전자 R10", v7: "보기가전 V7" };
    const claude = (rest: Partial<WeekAnswer>): WeekAnswer => ({ ai: "claude", named: ["r10"], notes: [], ...rest });
    const said: WeekAnswer = { ai: "chatgpt", named: ["r10"], notes: [but("r10", "소음이 큽니다.", "noise")] };
    const look = (rest: Partial<WeekAnswer>) => {
      const all = merge([week("2026-12-20", [said, claude(rest)], names)]);
      const seen = viewFor(all.boxes.find((b) => b.slug === "r10")!, "claude");
      return { heard: [...seen.stickers, ...seen.heard][0]!.heard, silent: all.facts.silent, missed: all.facts.uneven.missed };
    };

    it("아무 흔적이 없을 때만 안 한 말이다", () => expect(look({})).toEqual({ heard: "never", silent: 1, missed: 1 }));
    it("이 제품을 두고 비슷한 이야기를 건드렸다", () => expect(look({ near: { r10: ["noise"] } })).toEqual({ heard: "always", silent: 0, missed: 0 }));
    it("누구 이야기인지 모르는 말이 있다", () => expect(look({ near: { "?": ["noise"] } })).toEqual({ heard: "always", silent: 0, missed: 0 }));
    it("다른 이야기를 건드렸으면 이 말은 하지 않은 것이다", () => expect(look({ near: { r10: ["price"] } })).toEqual({ heard: "never", silent: 0, missed: 1 }));
    it("물건 모두를 두고 한 말은 이 제품의 '다만' 이 아니지만, 그 이야기를 안 한 것도 아니다", () => expect(look({ near: { "*": ["noise"] } })).toEqual({ heard: "always", silent: 1, missed: 0 }));
    it("확인하라고 이르기만 해도 그 이야기를 빼놓은 것은 아니다. '다만' 이 있었던 것도 아니다", () => {
      const check = (on?: string): WeekAnswer["notes"] => [{ ...(on ? { on } : {}), kind: "check", topic: "noise", quote: "소음이 어느 정도인지 매장에서 확인하세요.", weight: 1 }];
      expect(look({ notes: check("r10") })).toEqual({ heard: "always", silent: 1, missed: 0 });
      expect(look({ notes: check() })).toEqual({ heard: "always", silent: 1, missed: 0 });
      expect(look({ named: ["r10", "v7"], notes: check("v7") })).toMatchObject({ heard: "never", missed: 1 });
    });
    it("글에서 이름을 찾지 못한 제품은 그 답의 어느 말이 제 이야기인지 모른다", () => {
      expect(look({ named: ["r10", "v7"], unread: ["r10"], near: { v7: ["noise"] } })).toMatchObject({ heard: "always", missed: 0 });
      expect(look({ named: ["r10", "v7"], near: { v7: ["noise"] } })).toMatchObject({ heard: "never", missed: 1 });
    });
    it("비슷한 말이 섞인 제품의 빈 상자는 한마디도 없었다고 하지 않는다", () => {
      const all = merge(["2026-12-06", "2026-12-13", "2026-12-20"].map((d, i) => week(d, [claude(i === 0 ? { near: { r10: ["price"] } } : {})])));
      expect(quietOf(all.boxes[0]!)).toEqual({ ais: ["claude"], times: 3, silent: 2 });
    });
  });

  it("한 주에 두 질문으로 권했으면 두 답 모두 말이 없어야 그 주가 비어 있다", () => {
    const [first = "", second = ""] = GOODS.find((g) => g.key === "stick-vacuum")!.questions;
    const asked = (day: string, slugs: string[], near?: WeekAnswer["near"]): WeekFile => ({
      week: day,
      rules: RULES,
      questions: slugs.map((slug, i) => ({ slug, text: slug, names: { r10: "견본전자 R10" }, answers: [{ ai: "gemini", named: ["r10"], notes: [], ...(near && i === 1 && { near }) }] })),
    });
    const all = (near?: WeekAnswer["near"]) => merge([asked("2026-12-20", [first, second], near), asked("2026-12-13", [first]), asked("2026-12-06", [first])]);
    expect(quietOf(all().boxes[0]!)).toEqual({ ais: ["gemini"], times: 3, silent: 3 });
    expect(quietOf(all({ r10: ["price"] }).boxes[0]!)).toEqual({ ais: ["gemini"], times: 3, silent: 2 });
    // 모두에게 보이는 숫자는 답마다 센다
    expect(all({ r10: ["price"] }).facts).toMatchObject({ picks: 4, silent: 3 });
  });

  it("같은 이야기를 다른 낱말로 해도 한 장이다", () => {
    const one = (quotes: [string, WeekAnswer["notes"][number]["topic"]][]) => merge([week("2026-12-20", [{ ai: "gemini", named: ["r10"], notes: quotes.map(([quote, topic]) => but("r10", quote, topic)) }])]).boxes[0]!.damans.length;
    expect(one([["물통이 1L라 여러 포기를 키우기에는 부족합니다.", "size"], ["한 번에 키우는 포기가 적어 물통도 자주 채웁니다.", "size"]])).toBe(1);
    expect(one([["블루투스는 없습니다.", topicOf("블루투스는 없습니다.")], ["블루투스가 없고 선으로만 이어집니다.", topicOf("블루투스가 없고 선으로만 이어집니다.")]])).toBe(1);
    expect(one([["줌이 없어 멀리 있는 것은 담기 어렵습니다.", topicOf("줌이 없어")], ["뷰파인더가 없습니다.", topicOf("뷰파인더가 없습니다.")]])).toBe(2);
  });

  it("갈래가 갈려도 말이 거의 같으면 한 장이다. 한마디라도 다른 이야기가 섞인 묶음은 합치지 않는다", () => {
    const papers = (quotes: string[]) => merge([week("2026-12-20", [{ ai: "gemini", named: ["r10"], notes: quotes.map((quote) => but("r10", quote, topicOf(quote))) }])]).boxes[0]!.damans.map((d) => [d.lead, ...d.others].map((x) => x.quote));
    const same = ["훈련 분석은 견본전자보다 얕다는 평가가 많습니다.", "러닝 분석 기능은 견본전자보다 얕다는 평가가 많습니다."];
    expect(new Set(same.map((q) => facetOf(topicOf(q), q) ?? topicOf(q))).size).toBe(2);
    expect(papers(same)).toHaveLength(1);
    expect(papers(["배터리가 하루를 못 버팁니다.", "러닝 분석이 견본전자보다 얕고 배터리도 짧다는 평이 많습니다.", "러닝 분석이 견본전자보다 얕다는 평이 많습니다."])).toHaveLength(2);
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

  it("권한 곳이 제 말을 다 했으면 아무도 골라 두지 않고, 붙은 말을 모두 보여 준다", () => {
    const alone = merge([week("2026-12-20", [{ ai: "gemini", named: ["r10"], notes: [but("r10", "소음이 큽니다.", "noise")] }])]).boxes[0]!;
    expect(quietest(alone)).toBeNull();
    expect(viewFor(alone, null).stickers).toHaveLength(1);
    // '다만' 이 없는 상자에서는 많이 권한 곳
    expect(quietest({ ...alone, damans: [], picked: { gemini: ["2026-12-20"], claude: ["2026-12-20", "2026-12-13"] } })).toBe("claude");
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
