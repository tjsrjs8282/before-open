// 곳마다 '다만' 없이 권한 몫 — 첫 화면과 센 방법이 같이 쓴다.

import { AI_IDS, type AiId, ON_SEARCH } from "./daman/ai.ts";
import type { Facts } from "./daman/merge.ts";

export interface Silence {
  ai: AiId;
  picks: number;
  silent: number;
  rate: number;
}

/** 말이 없던 곳부터 */
export const silenceOf = ({ byAi }: Pick<Facts, "byAi">): Silence[] =>
  AI_IDS.flatMap((ai) => {
    const count = byAi[ai];
    return count && count.picks > 0 ? [{ ai, ...count, rate: count.silent / count.picks }] : [];
  }).sort((a, b) => b.rate - a.rate);

/** 검색하면 뜨는 두 곳이 나머지 모두보다 말이 없을 때만 그 둘 — 새 주가 담겨 달라지면 화면이 그 말을 하지 않는다 */
export const quietOnSearch = (all: readonly Silence[]): Silence[] => {
  const top = all.slice(0, ON_SEARCH.length);
  return all.length > top.length && top.every((x) => ON_SEARCH.includes(x.ai)) ? top : [];
};

/** 열 번에 몇 번꼴인가 */
export const ofTen = (rate: number): number => Math.round(rate * 10);

/** '적어도' 라고 말할 때는 앞 두 자리만 남기고 내려 적는다 — 묶음 전체에 붙은 주의처럼 규칙이 놓치는 몫까지 덮는다 */
export const atLeast = (count: number): number => {
  const unit = 10 ** Math.max(0, String(Math.floor(count)).length - 2);
  return Math.floor(count / unit) * unit;
};
