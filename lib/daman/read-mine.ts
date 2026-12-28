// 붙여 넣은 글에서 아는 제품 이름을 찾고, 매주 재는 답과 똑같은 규칙으로 '다만' 을 읽는다.

import { goodsByKey } from "../goods.ts";
import type { IndexFile } from "../index-file.ts";
import { readBack } from "./back.ts";
import { createMatcher, foldText } from "./match.ts";
import type { Mine } from "./mine.ts";
import { readAnswer } from "./notes.ts";
import { plain } from "./text.ts";

/** 이보다 짧으면 받은 답이 아니라 이름만 적은 것이다 */
export const SHORT = 30;

/** 같은 제품을 다르게 적은 상자가 여럿이면 보고 있던 상자로 읽는다 — '린클 Prime300' 과 '린클 프라임 300' */
const seenAs = (boxes: IndexFile["boxes"], here: string | undefined): IndexFile["boxes"] => {
  const mine = boxes.find((b) => b.s === here);
  if (!mine) return boxes;
  const bare = (name: string) => foldText(name.replace(/\([^)]*\)/g, " "));
  return boxes.filter((b) => b === mine || (foldText(b.n) !== foldText(mine.n) && bare(b.n) !== bare(mine.n)));
};

/** 아는 제품이 하나도 없으면 null — here 는 보고 있던 상자 */
export const readMine = (text: string, file: IndexFile, here?: string, at = Date.now()): Mine | null => {
  const boxes = seenAs(file.boxes, here);
  const hits = createMatcher(boxes.map((b) => ({ slug: b.s, name: b.n }))).find(plain(text));
  const known = new Map(boxes.map((b) => [b.s, b]));
  const slugs = [...new Set(hits.map((h) => h.slug))];
  // 답 하나는 물건 하나에 대한 것이다 — 이어폰을 묻고 받은 글에 스쳐 간 휴대폰 이름은 산 물건이 아니다
  const count = new Map<string, number>();
  for (const slug of slugs) count.set(known.get(slug)!.g, (count.get(known.get(slug)!.g) ?? 0) + 1);
  const goods = [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!goods) return null;
  const products = slugs.filter((slug) => known.get(slug)!.g === goods).map((slug) => ({ slug, name: known.get(slug)!.n }));
  const pool = boxes.filter((b) => b.g === goods).map((b) => ({ slug: b.s, name: b.n }));
  const { notes, near, unread } = readAnswer({ model_id: "", measured_at: "", status: "ok", response_text: text, entities: products }, goodsByKey(goods)?.called, pool);
  return {
    at,
    products,
    answer: { notes: notes.map((n) => ({ ...(n.entity ? { on: n.entity } : {}), kind: n.kind, topic: n.topic, quote: n.quote, weight: n.weight })), near, unread },
    back: readBack(text).some((b) => b.about !== "open"),
  };
};
