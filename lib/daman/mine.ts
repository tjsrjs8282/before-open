// 받은 답 — 보는 사람이 AI 한테 받은 글을 붙여 넣으면, 그 글이 이미 한 말은 떼고 빠진 말만 남긴다.
// 글은 이 브라우저를 떠나지 않는다. 글 전체는 적어 두지 않고, 권한 제품과 건드린 이야기만 이 탭에 남긴다.
// 글을 읽는 무거운 규칙은 read-mine.ts 에 있어서 붙여 넣을 때만 받는다.

import type { Day } from "../dates.ts";
import { alike, echoes, twins } from "./alike.ts";
import { type Box, type Daman, isNew, type Seen, type View } from "./box.ts";
import { facetOf, touches } from "./topics.ts";
import { tracesOf } from "./traces.ts";
import type { WeekAnswer } from "./week.ts";

export interface Mine {
  /** 붙여 넣은 때 — 같은 상자에 다른 글을 넣으면 스티커를 처음부터 붙인다 */
  at: number;
  /** 이 글이 권한 제품 — 나온 차례대로 */
  products: { slug: string; name: string }[];
  answer: Pick<WeekAnswer, "notes" | "near" | "unread">;
  /** 산 물건을 돌려보내는 이야기를 꺼냈나 */
  back: boolean;
}

/** 이 글이 그 이야기를 했나 — '없다' 고 하려는 쪽이 조심해야 하니, 조금만 닮아도 한 것으로 친다 */
const told = (mine: Mine, traces: ReadonlySet<string>, slug: string, daman: Daman): boolean => {
  const quotes = [daman.lead, ...daman.others].map((s) => s.quote);
  return (
    mine.answer.notes.some((n) => (!n.on || n.on === slug) && (facetOf(n.topic, n.quote) === daman.id || quotes.some((q) => alike(n.quote, q) || twins(n.quote, q)))) ||
    quotes.some((q) => touches(traces, q) || [...traces].some((t) => echoes(t, q)))
  );
};

export const hasBox = (mine: Mine | null, slug: string): mine is Mine => mine !== null && mine.products.some((p) => p.slug === slug);

/** 받은 글과 견준 상자 — 빠진 말은 스티커로, 이미 들은 말은 속에 */
export const viewOfMine = (box: Box, mine: Mine, since: Day | null = null): View => {
  const traces = new Set(tracesOf(mine.answer, box.slug).all);
  const all = box.damans.map((daman): Seen => (told(mine, traces, box.slug, daman) ? { daman, heard: "always", said: 1, missed: 0 } : { daman, heard: "never", said: 0, missed: 1 }));
  const fresh = (x: Seen) => Number(isNew(x.daman, since));
  return { picked: 1, stickers: all.filter((x) => x.heard === "never").sort((a, b) => fresh(b) - fresh(a)), heard: all.filter((x) => x.heard === "always") };
};

/** 적어 둔 것을 되살린다 — 남이 고쳤거나 옛 판이 남긴 값이면 버린다 */
export const parseMine = (raw: string | null): Mine | null => {
  if (!raw) return null;
  try {
    const m = JSON.parse(raw) as Partial<Mine> | null;
    const ok = Array.isArray(m?.products) && m.products.every((p) => typeof p?.slug === "string" && typeof p?.name === "string") && Array.isArray(m.answer?.notes) && m.answer.notes.every((n) => typeof n?.quote === "string" && typeof n?.topic === "string");
    return ok ? (m as Mine) : null;
  } catch {
    return null;
  }
};
