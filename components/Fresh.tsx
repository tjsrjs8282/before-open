// 이번 일요일에 새로 붙은 말 — 매주 다시 물어서 달라지는 것. 다시 올 까닭이 여기 있다.

import Link from "next/link";
import { freshOf, headlines } from "@/lib/daman/fresh";
import { addDays, monthDay, monthDayWeek } from "@/lib/dates";
import { LOOKS } from "@/lib/looks";
import { allBoxes } from "@/lib/page-data";
import { store } from "@/lib/store";
import { sourceText } from "@/lib/words";
import s from "./fresh.module.css";
import { Q } from "./Q";
import { Words } from "./Words";

export const Fresh = () => {
  const [week, before] = store().facts.weeks;
  if (!week || !before) return null;
  const all = freshOf(allBoxes(), week);
  const shown = headlines(all, 6);
  if (shown.length === 0) return null;
  const n = new Set(all.map((f) => f.box.slug)).size;
  return (
    <section className={s.face} aria-labelledby="fresh" data-outer>
      <div className={s.in}>
        <h2 id="fresh">
          {monthDay(week)}에 새로 붙은 <Q>‘다만’</Q> {all.length}장
        </h2>
        <p>
          일요일마다 AI들에게 같은 것을 다시 묻습니다. 이번에는 전부터 권하던 제품 {n}개에 처음 듣는 말이 나왔습니다. 다음은 {monthDayWeek(addDays(week, 7))}입니다.
        </p>
        <ul>
          {shown.map(({ box, daman }, i) => (
            <li key={daman.id}>
              {/* since — 그 주 뒤에 나온 말을 맨 앞에 붙여 달라는 표시 */}
              <Link href={`/b/${encodeURIComponent(box.slug)}?since=${before}`} data-tone={LOOKS[i % LOOKS.length]!.tone}>
                <b>{box.name}</b>
                <span>
                  “{daman.lead.cut ? "… " : ""}
                  <Words>{daman.lead.quote}</Words>”
                </span>
                <small>{sourceText(daman.lead.ai, daman.lead.week)}</small>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
