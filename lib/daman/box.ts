// 상자 하나 = 제품 하나. 화면과 스크립트가 같이 쓴다.

import type { Day } from "../dates.ts";
import { AI_IDS, type AiId } from "./ai.ts";
import type { TopicId } from "./topics.ts";

/** AI 가 한 말 하나 — 언제 어느 질문에서 했는지까지 */
export interface Saying {
  ai: AiId;
  week: Day;
  /** GenRank.com 질문 */
  q: string;
  quote: string;
  cut?: true;
}

export interface Daman {
  id: string;
  topic: TopicId;
  /** 스티커에 찍을 말 */
  lead: Saying;
  /** 같은 이야기를 한 다른 답 — AI 마다 가장 새것 하나 */
  others: Saying[];
  /** 이 말을 한 주: AI → 주 목록(새것부터) */
  said: Partial<Record<AiId, Day[]>>;
  /** 또렷하게 뽑지는 못했지만 비슷한 이야기를 했을 수 있는 주 — 이 주에는 '하지 않았다' 고 하지 않는다 */
  maybe?: Partial<Record<AiId, Day[]>>;
  /** 처음 나온 주 */
  first: Day;
}

export interface Box {
  slug: string;
  name: string;
  /** 물건 갈래 */
  goods: string;
  questions: string[];
  /** AI 가 이 제품을 권한 주(새것부터) */
  picked: Partial<Record<AiId, Day[]>>;
  damans: Daman[];
  checks: Saying[];
  /** '다만' 을 찾지 못한 상자에서, 한마디도 없던 것이 확실한 추천의 수 — 권한 횟수와 같아야 '아무도 적지 않았다' 고 한다 */
  silent?: number;
}

/** never 권하면서 한 번도 안 했다 · sometimes 안 한 적이 있다 · always 안 한 적이 없다 */
export type Heard = "never" | "sometimes" | "always";

export interface Seen {
  daman: Daman;
  heard: Heard;
  /** 그 AI 가 이 말을 한 주의 수 */
  said: number;
  /** 권하면서 이 말을 하지 않은 것이 확실한 주의 수 */
  missed: number;
}

export interface View {
  /** 그 AI 가 이 제품을 권한 주의 수 — 0 이면 잰 주에는 권한 적이 없다 */
  picked: number;
  /** 스티커로 붙일 것: 한 번도 안 한 말 → 했다 안 했다 한 말 */
  stickers: Seen[];
  /** 그 AI 가 권할 때마다 한 말 — 비슷하게만 했을 수도 있다 */
  heard: Seen[];
}

const sayers = (d: Daman): number => Object.keys(d.said).length;

/** 상자를 뜯은 뒤에 처음 나온 말인가 — since 는 뜯을 때 가장 새로 잰 주 */
export const isNew = (daman: Daman, since: Day | null): boolean => since !== null && daman.first > since;

/** 그 AI 에게 물어본 사람에게 이 상자가 어떻게 보이나 — ai 가 null 이면 어디서 물었는지 모른다. 뜯은 뒤에 새로 나온 말은 맨 앞에 */
export const viewFor = (box: Box, ai: AiId | null, since: Day | null = null): View => {
  const picked = ai ? (box.picked[ai]?.length ?? 0) : 0;
  const all: Seen[] = box.damans.map((daman) => {
    const said = ai ? (daman.said[ai]?.length ?? 0) : 0;
    const missed = Math.max(0, picked - said - (ai ? (daman.maybe?.[ai]?.length ?? 0) : 0));
    // 권한 적이 없는 AI 와 '모르겠다' 는 모두 처음 듣는 말로 붙인다
    const heard: Heard = missed === picked && said === 0 ? "never" : missed > 0 ? "sometimes" : "always";
    return { daman, heard, said, missed };
  });
  const order: Record<Heard, number> = { never: 0, sometimes: 1, always: 2 };
  const sorted = all
    .map((seen, i) => ({ seen, i }))
    .sort((a, b) => Number(isNew(b.seen.daman, since)) - Number(isNew(a.seen.daman, since)) || order[a.seen.heard] - order[b.seen.heard] || sayers(b.seen.daman) - sayers(a.seen.daman) || a.i - b.i)
    .map((x) => x.seen);
  return { picked, stickers: sorted.filter((s) => s.heard !== "always"), heard: sorted.filter((s) => s.heard === "always") };
};

/** 이 상자를 처음 열었을 때 골라 둘 AI — 권하면서 가장 말을 아낀 곳. 권한 곳마다 제 말을 다 했으면 아무도 고르지 않고 붙은 말을 모두 보여 준다 */
export const quietest = (box: Box): AiId | null => {
  let best: { ai: AiId; score: number } | null = null;
  for (const ai of AI_IDS) {
    const { picked, stickers } = viewFor(box, ai);
    if (picked === 0 || (box.damans.length > 0 && stickers.length === 0)) continue;
    const never = stickers.filter((s) => s.heard === "never").length;
    const score = never * 10 + (stickers.length - never) * 3 + Math.min(picked, 5);
    if (!best || score > best.score) best = { ai, score };
  }
  return best?.ai ?? null;
};

/** 이 제품을 권한 횟수 — AI 하나가 한 주에 한 번 */
export const timesOf = (box: Pick<Box, "picked">): number => Object.values(box.picked).reduce((n, weeks) => n + weeks.length, 0);

/** '다만'을 찾지 못한 제품 — 누가 몇 번 권했고, 그 가운데 몇 번이 한마디도 없던 것이 확실한가 */
export interface Quiet {
  ais: AiId[];
  times: number;
  silent: number;
}
export const quietOf = (box: Box): Quiet | null => {
  const times = timesOf(box);
  return box.damans.length > 0 || times === 0 ? null : { ais: AI_IDS.filter((ai) => box.picked[ai]), times, silent: box.silent ?? 0 };
};

/** 가장 새로 잰 주 */
export const lastWeek = (box: Box): Day => {
  const weeks = Object.values(box.picked).flat();
  return weeks.reduce((a, b) => (a > b ? a : b), weeks[0] ?? "");
};
