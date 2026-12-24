// 「관공서의 공휴일에 관한 규정」(대통령령 제36290호, 2026. 5. 11. 시행) 제2조 · 제3조를 그대로 셈으로 옮긴 것.
// 날짜표를 적어 두지 않고 규정으로 셈하는 까닭: 대체공휴일은 해마다 달라지고, 2026년에 노동절과 제헌절이 새로 들어왔다.
// 음력 명절만 날짜를 적는다(시험이 달력으로 다시 확인한다). 정부가 그때그때 정하는 임시공휴일은 EXTRA 에 더한다.

import { addDays, type Day, weekday, yearOf } from "../dates.ts";

/** 음력 1월 1일 · 4월 8일 · 8월 15일이 양력으로 며칠인가 */
const LUNAR: Record<number, { seollal: Day; buddha: Day; chuseok: Day }> = {
  2026: { seollal: "2026-02-17", buddha: "2026-05-24", chuseok: "2026-09-25" },
  2027: { seollal: "2027-02-07", buddha: "2027-05-13", chuseok: "2027-09-15" },
  2028: { seollal: "2028-01-27", buddha: "2028-05-02", chuseok: "2028-10-03" },
};

/** 제2조 제10호의2 · 제11호 — 선거일과 정부가 수시로 정하는 날 */
const EXTRA: Record<Day, string> = {
  "2026-06-03": "지방선거일",
  "2028-04-12": "국회의원 선거일",
};

/** satToo: 토요일과 겹쳐도 대체공휴일이 생기는가(제3조 제1항 제1호) · sunOnly: 일요일만(제2호) · none: 없음 */
type Rule = "satToo" | "sunOnly" | "none";

interface Fixed {
  day: Day;
  name: string;
  rule: Rule;
}

const fixedOf = (year: number): Fixed[] => {
  const lunar = LUNAR[year];
  const on = (md: string, name: string, rule: Rule): Fixed => ({ day: `${year}-${md}`, name, rule });
  const three = (mid: Day, name: string): Fixed[] => [
    { day: addDays(mid, -1), name: `${name} 전날`, rule: "sunOnly" },
    { day: mid, name, rule: "sunOnly" },
    { day: addDays(mid, 1), name: `${name} 다음 날`, rule: "sunOnly" },
  ];
  return [
    // 규정에는 '1월 1일', '기독탄신일'로 적혀 있다. 화면에는 부르는 이름으로 쓴다
    on("01-01", "새해 첫날", "none"),
    on("03-01", "삼일절", "satToo"),
    on("05-01", "노동절", "satToo"),
    on("05-05", "어린이날", "satToo"),
    on("06-06", "현충일", "none"),
    on("07-17", "제헌절", "satToo"),
    on("08-15", "광복절", "satToo"),
    on("10-03", "개천절", "satToo"),
    on("10-09", "한글날", "satToo"),
    on("12-25", "성탄절", "satToo"),
    ...(lunar ? [...three(lunar.seollal, "설날"), { day: lunar.buddha, name: "부처님 오신 날", rule: "satToo" } as Fixed, ...three(lunar.chuseok, "추석")] : []),
  ];
};

const cache = new Map<number, Map<Day, string>>();

/** 그해의 공휴일(일요일 빼고) — 날짜 → 이름 */
export const holidaysOf = (year: number): Map<Day, string> => {
  const known = cache.get(year);
  if (known) return known;

  const fixed = fixedOf(year).sort((a, b) => a.day.localeCompare(b.day));
  const out = new Map<Day, string>();
  for (const f of fixed) if (!out.has(f.day)) out.set(f.day, f.name);
  for (const [day, name] of Object.entries(EXTRA)) if (yearOf(day) === year && !out.has(day)) out.set(day, name);

  // 제3조 — 겹치면 그 공휴일 다음의 첫 번째 비공휴일. 그날이 토요일이면 그다음 비공휴일(제3항).
  const base = new Map(out);
  const isRest = (day: Day): boolean => weekday(day) === 0 || out.has(day);
  fixed.forEach((f, i) => {
    const w = weekday(f.day);
    const onSunday = w === 0 && f.rule !== "none";
    const onSaturday = w === 6 && f.rule === "satToo";
    // 제3호 — 토 · 일이 아닌 날에 다른 공휴일과 겹치는 경우. 겹친 둘 가운데 뒤엣것 하나만 센다.
    const doubled = w !== 0 && w !== 6 && f.rule !== "none" && fixed.some((g, j) => j < i && g.day === f.day) && base.has(f.day);
    if (!onSunday && !onSaturday && !doubled) return;
    let day = addDays(f.day, 1);
    while (isRest(day) || weekday(day) === 6) day = addDays(day, 1);
    out.set(day, `${f.name.replace(/ (전날|다음 날)$/, "")} 대체공휴일`);
  });

  cache.set(year, out);
  return out;
};

/** 쉬는 날이면 그 까닭, 아니면 null — 민법 제161조의 '토요일 또는 공휴일' */
export const restReason = (day: Day): string | null => {
  const named = holidaysOf(yearOf(day)).get(day);
  if (named) return named;
  const w = weekday(day);
  if (w === 0) return "일요일";
  if (w === 6) return "토요일";
  return null;
};

/** 음력 명절 날짜를 적어 둔 해인가 — 아니면 마감일이 하루 이틀 틀릴 수 있다 */
export const knowsYear = (year: number): boolean => year in LUNAR;

export const lunarTable = LUNAR;
