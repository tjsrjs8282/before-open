// 물건을 고를 때 브라우저가 받는 작은 목록 — /data/index.json

import type { Box } from "./daman/box.ts";
import type { Day } from "./dates.ts";
import type { GroupId } from "./goods.ts";

export interface IndexFile {
  /** 가장 새로 잰 주 */
  week: Day;
  goods: { key: string; name: string; group: GroupId }[];
  /** s 주소 이름 · n 제품 이름 · g 물건 갈래 · f 붙은 말마다 처음 나온 주 */
  boxes: { s: string; n: string; g: string; f: Day[] }[];
}

/** 물건 하나의 상자마다 붙은 말 — /data/box/<물건> */
export type Shelf = Pick<Box, "slug" | "damans">[];

/** 이름으로 좁히기 — 띄어쓰기와 대소문자를 가리지 않는다 */
export const narrow = (file: IndexFile, typed: string): IndexFile["boxes"] => {
  const flat = (s: string) => s.toLowerCase().replace(/\s+/g, "");
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return file.boxes;
  const names = new Map(file.goods.map((g) => [g.key, g.name]));
  return file.boxes.filter((b) => {
    const all = flat(`${b.n} ${names.get(b.g) ?? ""}`);
    return words.every((w) => all.includes(w)) || all.includes(flat(typed));
  });
};
