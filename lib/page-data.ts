// 페이지가 화면 조각에 넘길 것을 한데 모은다.

import type { ParcelProps } from "@/components/Parcel";
import { barcodePath } from "./barcode";
import type { AiId } from "./daman/ai";
import type { Asked } from "./daman/asked";
import { type Box, quietest, type Seen, timesOf, viewFor } from "./daman/box";
import { freshOf } from "./daman/fresh";
import type { Kind } from "./daman/merge";
import { addDays } from "./dates";
import { goodsByKey } from "./goods";
import { genrank } from "./site";
import { store } from "./store";

/** 목록에 없는 제품이 왔을 때 여는 상자 — 주소는 any--<물건> */
const ANY = "any--";
const anyBox = (kind: Kind): Box => ({
  slug: `${ANY}${kind.key}`,
  name: goodsByKey(kind.key)?.name ?? kind.key,
  goods: kind.key,
  questions: kind.questions.map((q) => q.slug),
  picked: {},
  damans: [],
  checks: [],
});
export const isAny = (box: Box): boolean => box.slug.startsWith(ANY);
export const anyBoxes = (): Box[] => [...store().kinds.values()].map(anyBox);

/** 이번 주에 새로 붙은 말의 수와, AI 들에게 다시 묻는 날. 상자마다 같아서 한 번만 센다 */
let news: ParcelProps["news"] | undefined;

export const parcelOf = (box: Box, ai?: AiId | null): ParcelProps => {
  const { kinds, facts } = store();
  const kind = kinds.get(box.goods);
  const week = facts.weeks[0] ?? "2026-12-20";
  news ??= { n: freshOf(allBoxes(), week).length, next: addDays(week, 7) };
  return {
    box,
    source: isAny(box) ? genrank.question(box.questions[0] ?? "") : genrank.entity(box.slug),
    goods: { key: box.goods, name: goodsByKey(box.goods)?.name ?? box.goods },
    // 제품에 붙은 말이 있으면 그것만 붙인다
    common: box.damans.length === 0 ? (kind?.damans ?? []) : [],
    checks: kind?.checks ?? [],
    ai: ai === undefined ? quietest(box) : ai,
    week,
    news,
    // 한 번이라도 나왔으면 말하지 않는다
    untold: facts.back.seven === 0 && facts.back.answers > 0 ? facts.back.answers : null,
    barcode: barcodePath(week.replaceAll("-", ""), 24),
  };
};

/** 주소 조각은 한글이 퍼센트로 올 수도, 그대로 올 수도 있다 */
export const boxAt = (slug: string): Box | undefined => {
  const { boxes, kinds } = store();
  const plain = boxes.get(slug);
  if (plain) return plain;
  const kind = slug.startsWith(ANY) ? kinds.get(slug.slice(ANY.length)) : undefined;
  if (kind) return anyBox(kind);
  try {
    return boxes.get(decodeURIComponent(slug));
  } catch {
    return undefined;
  }
};

export const allBoxes = (): Box[] => [...store().boxes.values()];
/** 저마다 붙은 말이 있는 상자 */
export const loudBoxes = (): Box[] => allBoxes().filter((b) => b.damans.length > 0);

/** 공유 그림을 따로 그려 두는 상자 — 많이 권해진 것부터. 나머지는 물건 그림을 쓴다 */
const CARDS_MAX = 400;
export const cardBoxes = (): Box[] => loudBoxes().sort((a, b) => timesOf(b) - timesOf(a)).slice(0, CARDS_MAX);
export const cardOf = (box: Box): string => {
  const own = cardBoxes().some((b) => b.slug === box.slug);
  // 주가 바뀌면 그림도 바뀐다 — 받아 간 쪽이 옛 그림을 붙들지 않게 주소에 주를 적는다
  return own ? `/b/${encodeURIComponent(box.slug)}/card.jpg?w=${store().facts.weeks[0]}` : `/k/${box.goods}/opengraph-image`;
};

/** 질문 화면의 한 줄 — 그 AI 가 권한 제품 하나 */
export interface AskedRow {
  slug: string;
  name: string;
  /** 권하면서 빼놓은 말의 수. 누구도 또렷한 '다만'을 적지 않은 제품이면 null */
  left: number | null;
}

/** 그 AI 가 이 질문에 권한 것 — 한두 번 스친 이름은 상자가 없어 이름만 따로 돌려준다 */
export const rowsOf = (asked: Asked, ai: AiId): { rows: AskedRow[]; others: string[] } => {
  const rows: AskedRow[] = [];
  const others: string[] = [];
  for (const slug of asked.answers.find((a) => a.ai === ai)?.named ?? []) {
    const box = store().boxes.get(slug);
    if (box) rows.push({ slug, name: box.name, left: box.damans.length === 0 ? null : viewFor(box, ai).stickers.length });
    else others.push(asked.names[slug]!);
  }
  return { rows, others };
};

/** 공유 그림에 붙일 스티커 한 장 */
export interface Face {
  seen: Seen;
  ai: AiId | null;
  picked: number;
}

export const faceOf = (box: Box, ai: AiId | null = quietest(box)): Face => {
  const view = viewFor(box, ai);
  return { seen: (view.stickers[0] ?? view.heard[0])!, ai, picked: view.picked };
};

/** 이 질문에 가장 말을 아낀 곳의 첫 장. 붙은 말이 없으면 물건 그림과 같다 */
export const faceOfAsked = (asked: Asked): Face => {
  const best = asked.answers.flatMap(({ ai }) => rowsOf(asked, ai).rows.map((row) => ({ ai, ...row }))).sort((a, b) => (b.left ?? 0) - (a.left ?? 0))[0];
  return best?.left ? faceOf(store().boxes.get(best.slug)!, best.ai) : faceOfKind(store().kinds.get(asked.goods)!);
};

/** 말이 가장 많이 붙은 상자의 첫 장. 제품 이름이 나온 적 없는 물건이면 물건 전체에 붙은 말 */
export const faceOfKind = (kind: Kind): Face => {
  const box = kind.boxes.map((slug) => store().boxes.get(slug)!).sort((a, b) => b.damans.length - a.damans.length)[0];
  if (box) return faceOf(box);
  const lead = (kind.damans[0]?.lead ?? kind.checks[0])!;
  return { seen: { heard: "never", said: 0, missed: 0, daman: { id: kind.key, topic: "etc", lead, others: [], said: { [lead.ai]: [lead.week] }, first: lead.week } }, ai: null, picked: 0 };
};
