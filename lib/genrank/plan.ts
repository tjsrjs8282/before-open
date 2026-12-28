// 무엇을 어떤 차례로 받을지 정한다. 하루 몫이 넉넉하지 않아 새 주부터, 목록 위의 물건부터 받는다.

import type { Day } from "../dates.ts";
import { BULK_MAX } from "./client.ts";
import type { Run } from "./types.ts";

export interface Step {
  week: Day;
  slugs: string[];
  /** 가장 새 주는 여러 질문을 한 번에 받는다 — 지난주들은 하나씩만 된다 */
  bulk: boolean;
}

/** 다 잰 주만, 새것부터 */
export const doneWeeks = (runs: readonly Run[]): Day[] =>
  [...new Set(runs.filter((r) => r.scope === "national" && r.status === "completed").map((r) => r.week_start))].sort().reverse();

/** newest — 다 잰 주 가운데 가장 새것. 이 주만 한 번에 받을 수 있다 */
export const planSync = (weeks: readonly Day[], questions: readonly string[], has: (week: Day, slug: string) => boolean, newest: Day | undefined = weeks[0]): Step[] => {
  const steps: Step[] = [];
  weeks.forEach((week) => {
    const need = questions.filter((q) => !has(week, q));
    if (week === newest) for (let at = 0; at < need.length; at += BULK_MAX) steps.push({ week, slugs: need.slice(at, at + BULK_MAX), bulk: true });
    else for (const slug of need) steps.push({ week, slugs: [slug], bulk: false });
  });
  return steps;
};
