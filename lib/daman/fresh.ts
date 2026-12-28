// 이번 주에 처음 나온 말 — 전부터 권하던 제품에 새로 붙은 것만. 이번 주에 처음 권해진 제품이면 모든 말이 새것이라 소식이 못 된다.

import type { Day } from "../dates.ts";
import { type Box, type Daman, timesOf } from "./box.ts";

export interface Fresh {
  box: Box;
  daman: Daman;
}

export const freshOf = (boxes: readonly Box[], week: Day): Fresh[] =>
  boxes
    .filter((b) => Object.values(b.picked).some((weeks) => weeks.some((w) => w < week)))
    .flatMap((box) => box.damans.filter((d) => d.first === week).map((daman) => ({ box, daman })));

/** 첫 화면에 놓을 몇 가지 — 많이 권해진 제품부터, 물건마다 하나씩. 값 이야기는 어느 제품에나 붙어 뒤로 미룬다 */
export const headlines = (all: readonly Fresh[], max: number): Fresh[] => {
  const plain = (f: Fresh) => Number(f.daman.topic === "price") * 2 + Number(f.daman.lead.quote.length > 64 || f.daman.lead.quote.length < 14);
  const out: Fresh[] = [];
  for (const f of [...all].sort((a, b) => plain(a) - plain(b) || timesOf(b.box) - timesOf(a.box))) {
    if (out.length < max && !out.some((x) => x.box.goods === f.box.goods)) out.push(f);
  }
  return out;
};
