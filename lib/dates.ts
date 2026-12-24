// 날짜는 모두 한국 날짜 "2026-12-24" 꼴의 글로 다룬다.
// Date 를 그대로 넘기면 보는 사람의 시간대에 따라 하루가 밀린다.

export type Day = string;

const DAY_MS = 86_400_000;
const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

const toUtc = (day: Day): number => {
  const m = PATTERN.exec(day);
  if (!m) throw new Error(`날짜가 아닙니다: ${day}`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
};

const fromUtc = (ms: number): Day => new Date(ms).toISOString().slice(0, 10);

/** 달력에 있는 날짜인가 — 2027-02-30 은 아니다 */
export const isDay = (value: unknown): value is Day =>
  typeof value === "string" && PATTERN.test(value) && fromUtc(toUtc(value)) === value;

export const addDays = (day: Day, n: number): Day => fromUtc(toUtc(day) + n * DAY_MS);

/** b 가 a 보다 며칠 뒤인가 */
export const daysBetween = (a: Day, b: Day): number => Math.round((toUtc(b) - toUtc(a)) / DAY_MS);

/** 0 = 일요일 */
export const weekday = (day: Day): number => new Date(toUtc(day)).getUTCDay();

export const weekdayName = (day: Day): string => WEEKDAYS[weekday(day)] ?? "";

export const yearOf = (day: Day): number => Number(day.slice(0, 4));

/** 지금 한국은 며칠인가 */
export const todayInKorea = (now: Date = new Date()): Day =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** 12월 31일 */
export const monthDay = (day: Day): string => `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`;

/** 12월 31일(목) */
export const monthDayWeek = (day: Day): string => `${monthDay(day)}(${weekdayName(day)})`;

/** 2026.12.20 */
export const dotted = (day: Day): string => day.replaceAll("-", ".");

/** 그날 다음에 오는 일요일 — GenRank.com 한국 지수는 일요일마다 새로 잰다 */
export const nextSunday = (day: Day): Day => addDays(day, 7 - weekday(day));

/** 잰 지 아흐레가 넘었으면 새로 잰 답을 아직 못 가져온 것이다(재는 데 이레, 받아 오는 데 하루 이틀) */
export const isStale = (week: Day, today: Day): boolean => daysBetween(week, today) > 9;
