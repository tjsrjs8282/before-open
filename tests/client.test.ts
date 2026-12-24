import { describe, expect, it } from "vitest";
import { ApiError, createClient, QuotaError } from "@/lib/genrank/client";
import { parseResults, parseRuns, ShapeError } from "@/lib/genrank/parse";

const KEY = "grk_test";

const results = (slug = "q-1", week = "2026-12-20") => ({
  question: { id: "1", slug, text: "무선청소기 추천해 줘", categories: ["home-vacuums"] },
  week_start: week,
  models: [{ model_id: "openai/gpt-x", name: "ChatGPT", provider: "openai", weight: 0.25 }],
  responses: [
    { model_id: "openai/gpt-x", measured_at: "2026-12-20T01:00:00Z", response_text: "글", entities: [{ id: "e", slug: "e-1", name: "견본 A1", rank: 1, role: "answer" }], citations: [], status: "ok" },
    { model_id: "openai/gpt-x", measured_at: "2026-12-20T01:00:00Z", response_text: null, entities: [], citations: [], status: "empty" },
  ],
  entities: [],
});

/** 정해 둔 답을 차례로 주는 가짜 서버와 가짜 시계 */
const world = (answers: (() => Response)[]) => {
  let clock = 1_000_000;
  const slept: number[] = [];
  const asked: { url: string; at: number; auth: string | null }[] = [];
  const client = createClient({
    key: KEY,
    now: () => clock,
    sleep: async (ms) => {
      slept.push(ms);
      clock += ms;
    },
    fetch: (async (url: string, init?: RequestInit) => {
      asked.push({ url, at: clock, auth: new Headers(init?.headers).get("authorization") });
      const make = answers.shift();
      if (!make) throw new Error("더 줄 답이 없습니다");
      return make();
    }) as unknown as typeof fetch,
  });
  return { client, slept, asked };
};

const json = (body: unknown, headers: Record<string, string> = {}, status = 200) => () =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

describe("부르기", () => {
  it("키는 머리에만 싣고 주소에 언어와 주를 적는다", async () => {
    const { client, asked } = world([json(results())]);
    const r = await client.question("q-1", "2026-12-20");
    expect(r?.question.text).toBe("무선청소기 추천해 줘");
    expect(asked[0]?.url).toBe("https://www.genrank.com/api/v2/questions/q-1/results?language=ko&week=2026-12-20");
    expect(asked[0]?.auth).toBe(`Bearer ${KEY}`);
    expect(asked[0]?.url).not.toContain(KEY);
  });

  it("한도를 모를 때는 1분에 10번, 알고 나면 그 한도로 걷는다", async () => {
    const wide = { "X-RateLimit-Limit": "30", "X-RateLimit-Remaining": "20" };
    const { client, asked } = world([json({ runs: [] }), json({ runs: [] }, wide), json({ runs: [] }, wide)]);
    await client.runs(4);
    await client.runs(4);
    await client.runs(4);
    expect(asked[1]!.at - asked[0]!.at).toBe(6_000);
    // 둘째 부름이 떠날 때는 아직 10번으로 알고 있었다 — 그다음부터 2초 간격
    expect(asked[2]!.at - asked[1]!.at).toBeLessThanOrEqual(6_000);
  });

  it("1분 몫이 다 차면 창이 다시 열릴 때까지 기다린다", async () => {
    const full = { "X-RateLimit-Limit": "10", "X-RateLimit-Remaining": "0", "X-RateLimit-Reset": "1040" };
    const { client, asked } = world([json({ runs: [] }, full), json({ runs: [] })]);
    await client.runs(4);
    await client.runs(4);
    expect(asked[1]!.at).toBe(1_040_000);
  });

  it("429 는 Retry-After 만큼 쉬고 다시 부른다", async () => {
    const { client, slept } = world([json({ error: "slow", code: "RATE_LIMITED" }, { "Retry-After": "23" }, 429), json({ runs: [] })]);
    await client.runs(4);
    expect(slept).toContain(23_000);
  });

  it("503 도 기다렸다 다시 부르고, 끝내 안 되면 까닭을 던진다", async () => {
    const down = json({ error: "down", code: "UNAVAILABLE" }, { "Retry-After": "1" }, 503);
    const { client, asked } = world([down, down, down, down, down]);
    await expect(client.runs(4)).rejects.toMatchObject({ name: "ApiError", status: 503, code: "UNAVAILABLE" });
    expect(asked).toHaveLength(5);
  });

  it("하루 몫이 끝나면 되풀이하지 않고 멈춘다", async () => {
    const { client, asked } = world([json({ error: "used up", code: "QUOTA_EXCEEDED", retry_at: "2026-12-24T15:00:00.000Z" }, { "Retry-After": "3600" }, 429)]);
    const error = await client.runs(4).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(QuotaError);
    expect((error as QuotaError).retryAt).toBe("2026-12-24T15:00:00.000Z");
    expect(asked).toHaveLength(1);
  });

  it("재지 않은 주는 빈 칸, 없는 질문은 오류", async () => {
    const { client } = world([json({ error: "x", code: "WEEK_NOT_MEASURED" }, {}, 404), json({ error: "x", code: "NOT_FOUND" }, {}, 404)]);
    await expect(client.question("q-1", "2026-12-20")).resolves.toBeNull();
    await expect(client.question("none", "2026-12-20")).rejects.toBeInstanceOf(ApiError);
  });

  it("남은 몫을 기억한다", async () => {
    const { client } = world([json({ runs: [] }, { "X-Quota-Remaining": "58", "X-Quota-Month-Remaining": "942" })]);
    expect(client.left()).toEqual({ day: null, month: null });
    await client.runs(4);
    expect(client.left()).toEqual({ day: 58, month: 942 });
  });

  it("키가 아니면 부르기 전에 멈춘다 — 오류 글에 키를 적지 않는다", () => {
    expect(() => createClient({ key: "" })).toThrow(/GENRANK_API_KEY/);
    let why = "";
    try {
      createClient({ key: "sk-secret" });
    } catch (error) {
      why = String(error);
    }
    expect(why).toMatch(/grk_/);
    expect(why).not.toContain("sk-secret");
  });
});

describe("꼴 보기", () => {
  it("답이 없는 칸은 빈 글로 읽는다", () => {
    const r = parseResults(results());
    expect(r.responses[1]).toMatchObject({ response_text: "", status: "empty" });
  });

  it("모르는 꼴이면 어디가 다른지 말한다", () => {
    expect(() => parseRuns({ runs: [{ week_start: "어제", scope: "national", status: "completed" }] })).toThrow(/runs\[0\]\.week_start/);
    expect(() => parseResults({ ...results(), responses: {} })).toThrow(ShapeError);
  });
});
