// 내 상자 — 이 브라우저에만 적어 둔다. 서버로 보내지 않는다.

import { type AiId, isAiId } from "./daman/ai.ts";
import { type Day, isDay } from "./dates.ts";

export interface SavedBox {
  slug: string;
  name: string;
  ai: AiId | null;
  /** 받은 날 */
  day: Day | null;
  /** 저장할 때 가장 새로 잰 주 — 그 뒤에 처음 나온 말이 '새 다만'이다 */
  week: Day;
  decided: "keep" | "back" | null;
}

export const KEY = "before-open:boxes";
const MAX = 40;

const clean = (v: unknown): SavedBox | null => {
  if (typeof v !== "object" || v === null) return null;
  const b = v as Record<string, unknown>;
  if (typeof b.slug !== "string" || typeof b.name !== "string" || !isDay(b.week)) return null;
  return {
    slug: b.slug,
    name: b.name,
    ai: isAiId(b.ai) ? b.ai : null,
    day: isDay(b.day) ? b.day : null,
    week: b.week,
    decided: b.decided === "keep" || b.decided === "back" ? b.decided : null,
  };
};

/** 남이 고쳤거나 옛 판이 남긴 값이어도 읽을 수 있는 것만 남긴다 */
export const parseSaved = (raw: string | null): SavedBox[] => {
  if (!raw) return [];
  try {
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.map(clean).filter((b): b is SavedBox => b !== null) : [];
  } catch {
    return [];
  }
};

/** 같은 제품이면 바꿔 쓰고 맨 앞에 둔다 */
export const putSaved = (list: readonly SavedBox[], box: SavedBox): SavedBox[] => [box, ...list.filter((b) => b.slug !== box.slug)].slice(0, MAX);
export const dropSaved = (list: readonly SavedBox[], slug: string): SavedBox[] => list.filter((b) => b.slug !== slug);
