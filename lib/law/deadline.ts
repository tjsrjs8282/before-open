// 반품(청약철회) 마감일 — 받은 날부터 7일.
// 받은 날은 세지 않고(민법 제157조), 마지막 날이 토요일이나 공휴일이면 그다음 날로 밀린다(민법 제161조).

import { addDays, type Day, daysBetween } from "../dates.ts";
import { restReason } from "./holidays.ts";

export const RETURN_DAYS = 7;

export interface Deadline {
  /** 이날 밤 12시까지 */
  day: Day;
  /** 밀리기 전의 7일째 */
  seventh: Day;
  /** 밀리게 한 쉬는 날들 — 없으면 빈 목록 */
  moved: { day: Day; why: string }[];
}

export const returnDeadline = (received: Day): Deadline => {
  const seventh = addDays(received, RETURN_DAYS);
  const moved: Deadline["moved"] = [];
  let day = seventh;
  for (let why = restReason(day); why; why = restReason(day)) {
    moved.push({ day, why });
    day = addDays(day, 1);
  }
  return { day, seventh, moved };
};

export type Left = { state: "open"; days: number } | { state: "last" } | { state: "over"; days: number };

/** 오늘 기준으로 며칠 남았나 */
export const leftUntil = (deadline: Day, today: Day): Left => {
  const n = daysBetween(today, deadline);
  if (n > 0) return { state: "open", days: n };
  if (n === 0) return { state: "last" };
  return { state: "over", days: -n };
};
