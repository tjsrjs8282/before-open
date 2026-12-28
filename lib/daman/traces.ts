// 답이 그 제품을 두고 무슨 이야기를 건드렸나. 화면도 부르므로 답을 읽는 무거운 규칙(notes.ts)은 여기서 끌어오지 않는다.

import { traceOf } from "./alike.ts";
import { facetsIn } from "./topics.ts";
import type { WeekAnswer } from "./week.ts";

/** 물건 모두를 두고 한 말이 모이는 자리 */
export const ANYONE = "*";
/** 누구 이야기인지 모르는 말이 모이는 자리 */
export const SOMEONE = "?";

/** own 은 흠으로 읽힌 말만, all 은 확인하라고 이른 것까지 */
export const tracesOf = (answer: Pick<WeekAnswer, "notes" | "near" | "unread">, slug: string): { own: string[]; all: string[] } => {
  // 이름을 찾지 못한 제품은 그 답의 어느 말이 제 이야기인지 모른다
  const own = answer.unread?.includes(slug) ? Object.values(answer.near ?? {}).flat() : [...(answer.near?.[slug] ?? []), ...(answer.near?.[SOMEONE] ?? [])];
  // 확인하라고 이른 것도 그 이야기를 건드린 것이다 — '무게를 확인하세요' 라고 했으면 무게를 빼놓지는 않았다
  const asked = answer.notes.filter((n) => n.kind === "check" && (!n.on || n.on === slug)).flatMap((n) => [...facetsIn(n.quote), traceOf(n.quote)]);
  return { own, all: [...own, ...(answer.near?.[ANYONE] ?? []), ...asked] };
};
