// GenRank.com API 를 부르는 곳은 이 파일 하나다. 키는 서버(스크립트)에서만 읽는다.
// 지키는 것: 1분 한도에 맞춘 간격 · 429 와 503 의 Retry-After · 하루나 한 달 몫이 끝나면 그 자리에서 멈추기.

import type { Day } from "../dates.ts";
import { parseBulk, parseResults, parseRuns } from "./parse.ts";
import type { QuestionResults, Run } from "./types.ts";

export const API_BASE = "https://www.genrank.com/api/v2";
export const BULK_MAX = 50;

/** 하루 또는 한 달 몫을 다 썼다 — 기다려도 오늘은 안 되니 멈추고 다음에 잇는다 */
export class QuotaError extends Error {
  override name = "QuotaError";
  readonly retryAt: string | null;
  constructor(message: string, retryAt: string | null) {
    super(message);
    this.retryAt = retryAt;
  }
}

export class ApiError extends Error {
  override name = "ApiError";
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface ClientOptions {
  key: string;
  /** 시험용 가짜 서버를 볼 때만 바꾼다 */
  base?: string;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  log?: (line: string) => void;
}

export interface Client {
  runs(weeks: number): Promise<Run[]>;
  question(slug: string, week: Day): Promise<QuestionResults | null>;
  latest(slugs: readonly string[]): Promise<{ results: QuestionResults[]; missing: string[] }>;
  /** 마지막 답이 알려 준 오늘 남은 몫 — 아직 모르면 null */
  left(): { day: number | null; month: number | null };
}

const TRIES = 5;
const wait = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

const numberOf = (headers: Headers, name: string): number | null => {
  const raw = headers.get(name);
  if (raw === null || raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
};

export const createClient = (options: ClientOptions): Client => {
  const { key, base = API_BASE, fetch: go = fetch, sleep = wait, now = Date.now, log = () => {} } = options;
  if (!/^grk_\S+$/.test(key)) throw new Error("GENRANK_API_KEY 가 비었거나 grk_ 로 시작하지 않습니다. .env.local 을 봐 주세요.");

  // 받은 답의 머리가 알려 주기 전에는 가장 낮은 한도(1분에 10번)로 걷는다
  let gap = 60_000 / 10;
  let next = 0;
  let day: number | null = null;
  let month: number | null = null;

  const read = async (path: string, query: Record<string, string>): Promise<unknown> => {
    const url = `${base}${path}?${new URLSearchParams({ language: "ko", ...query })}`;
    for (let tried = 1; ; tried++) {
      const early = next - now();
      if (early > 0) await sleep(early);
      next = now() + gap;

      let res: Response;
      try {
        res = await go(url, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } });
      } catch (error) {
        if (tried >= TRIES) throw new ApiError(0, "NETWORK", `연결하지 못했습니다: ${error instanceof Error ? error.message : String(error)}`);
        log(`연결이 끊겨 다시 부릅니다 (${tried}/${TRIES})`);
        await sleep(2_000 * tried);
        continue;
      }

      const perMinute = numberOf(res.headers, "X-RateLimit-Limit");
      if (perMinute && perMinute > 0) gap = 60_000 / perMinute;
      day = numberOf(res.headers, "X-Quota-Remaining") ?? day;
      month = numberOf(res.headers, "X-Quota-Month-Remaining") ?? month;
      const reset = numberOf(res.headers, "X-RateLimit-Reset");
      if (numberOf(res.headers, "X-RateLimit-Remaining") === 0 && reset) next = Math.max(next, reset * 1000);

      if (res.ok) return await res.json();

      const body = (await res.json().catch(() => ({}))) as { error?: unknown; code?: unknown; retry_at?: unknown };
      const code = typeof body.code === "string" ? body.code : `HTTP_${res.status}`;
      const message = typeof body.error === "string" ? body.error : res.statusText;
      if (code === "QUOTA_EXCEEDED") throw new QuotaError(message, typeof body.retry_at === "string" ? body.retry_at : null);

      const again = res.status === 429 || res.status === 503 || res.status === 500;
      if (!again || tried >= TRIES) throw new ApiError(res.status, code, message);
      const seconds = numberOf(res.headers, "Retry-After") ?? 5 * tried;
      log(`${code}, ${seconds}초 뒤 다시 부릅니다 (${tried}/${TRIES})`);
      await sleep(seconds * 1000);
    }
  };

  return {
    runs: async (weeks) => parseRuns(await read("/runs", { weeks: String(weeks) })),

    question: async (slug, week) => {
      try {
        return parseResults(await read(`/questions/${encodeURIComponent(slug)}/results`, { week }));
      } catch (error) {
        // 그 주에 재지 않은 질문은 빈 칸이지 오류가 아니다
        if (error instanceof ApiError && error.code === "WEEK_NOT_MEASURED") return null;
        throw error;
      }
    },

    latest: async (slugs) => {
      if (slugs.length > BULK_MAX) throw new Error(`한 번에 ${BULK_MAX}개까지 부를 수 있습니다`);
      return parseBulk(await read("/questions/results", { slugs: slugs.join(",") }));
    },

    left: () => ({ day, month }),
  };
};
