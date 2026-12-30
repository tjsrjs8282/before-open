// 이번 일요일에 새로 붙은 말 — 매주 다시 물어서 달라지는 것. 다시 올 까닭이 여기 있다.

import Link from "next/link";
import { freshOf, headlines } from "@/lib/daman/fresh";
import { addDays, monthDay, monthDayWeek } from "@/lib/dates";
import { LOOKS } from "@/lib/looks";
import { allBoxes } from "@/lib/page-data";
import { genrank } from "@/lib/site";
import { store } from "@/lib/store";
import { TROUBLE } from "@/lib/trouble";
import { outText, sourceText } from "@/lib/words";
import s from "./fresh.module.css";
import { Going } from "./Going";
import { OutLink } from "./Marks";
import { Q } from "./Q";
import { Words } from "./Words";

export const Fresh = () => {
  const [week, before = week] = store().facts.weeks;
  if (!week) return null;
  const all = freshOf(allBoxes(), week);
  const shown = headlines(all, 6).map((f, i) => ({ ...f, tone: LOOKS[i % LOOKS.length]!.tone }));
  const n = new Set(all.map((f) => f.box.slug)).size;
  return (
    <section className={s.face} aria-labelledby="fresh" data-outer>
      <div className={s.in}>
        <h2 id="fresh">
          {monthDay(week)}에 새로 붙은 <Q>{all.length > 0 ? "‘다만’" : "‘다만’은"}</Q> {all.length > 0 ? `${all.length}장` : "없습니다"}
        </h2>
        {/* 한 장도 없으면 없다고 말한다 — 겉면의 '일요일마다 새 말이 붙습니다'가 이 자리로 데려온다 */}
        <p>
          일요일마다 AI들에게 같은 것을 다시 묻습니다. {all.length > 0 ? `이번에는 전부터 권하던 제품 ${n}개에 처음 듣는 말이 나왔습니다.` : TROUBLE.noFresh} 다음은 {monthDayWeek(addDays(week, 7))}입니다.
        </p>
        <ul>
          {shown.map(({ box, daman, tone }) => (
            <li key={daman.id} data-tone={tone}>
              {/* since — 그 주 뒤에 나온 말을 맨 앞에 붙여 달라는 표시 */}
              <Link href={`/b/${encodeURIComponent(box.slug)}?since=${before}`}>
                <b>{box.name}</b>
                <span>
                  “{daman.lead.cut ? "… " : ""}
                  <Words>{daman.lead.quote}</Words>”
                </span>
                <Going />
              </Link>
              <a href={genrank.answers(daman.lead.q)} target="_blank" rel="noopener" aria-label={`${sourceText(daman.lead.ai, daman.lead.week)}. ${outText(daman.lead.week, week).label}`}>
                {sourceText(daman.lead.ai, daman.lead.week)}
                <OutLink />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
