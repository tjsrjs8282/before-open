// 받은 날부터 마지막 날까지를 달력으로. 쉬는 날에 걸려 밀린 까닭도 여기서 바로 보인다.

import { addDays, type Day, daysBetween, weekday, weekdayName } from "@/lib/dates";
import { restReason } from "@/lib/law/holidays";
import s from "./calendar.module.css";

/** from 받은 날 · in 세는 날 · again AI 들에게 다시 묻는 날 · to 마지막 날 */
export type Mark = "from" | "in" | "again" | "to";
const SAY: Partial<Record<Mark, string>> = { from: "받은 날", again: "AI들에게 다시 묻는 날", to: "마지막 날" };

interface Props {
  from: Day;
  to: Day;
  /** 마지막 날보다 뒤면 없다 */
  again: Day | null;
  today: Day;
}

export const Calendar = ({ from, to, again, today }: Props) => {
  const first = addDays(from, -weekday(from));
  const weeks = Array.from({ length: Math.floor(daysBetween(first, to) / 7) + 1 }, (_, w) => Array.from({ length: 7 }, (_, i) => addDays(first, w * 7 + i)));
  const markOf = (day: Day): Mark | undefined => (day === to ? "to" : day === from ? "from" : day === again ? "again" : day > from && day < to ? "in" : undefined);
  return (
    <table className={s.calendar}>
      <caption>받은 날부터 마지막 날까지의 달력</caption>
      <thead>
        <tr>
          {weeks[0]!.map((day) => (
            <th key={day} scope="col">
              {weekdayName(day)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((days) => (
          <tr key={days[0]}>
            {days.map((day) => {
              const mark = markOf(day);
              const date = Number(day.slice(8, 10));
              const rest = restReason(day);
              const red = rest !== null && rest !== "토요일";
              return (
                <td key={day} data-mark={mark} data-rest={red || undefined} data-gone={(mark && day < today) || undefined}>
                  {(date === 1 || day === first) && <small>{Number(day.slice(5, 7))}월</small>}
                  {date}
                  {mark && SAY[mark] && <i> {SAY[mark]}</i>}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
