// 상자 앞면에 붙은 명세서 — 뜯으면 무엇이 나오는지. 누르면 그 자리로 바로 간다.

import { type Day, monthDayWeek } from "@/lib/dates";
import { SHOPS } from "@/lib/shops";
import type { Part } from "./Inside";
import s from "./packing.module.css";

interface Props {
  checks: number;
  deadline: Day | null;
  /** 이 날짜가 어디에도 없던 답의 수 */
  untold: number | null;
  onGo: (part: Part) => void;
}

export const Packing = ({ checks, deadline, untold, onGo }: Props) => {
  const rows: [Part, string, string][] = [
    ["law", "뜯어도 반품되는 까닭", "전자상거래법 제17조 글 그대로"],
    ["due", "돌려보낼 수 있는 마지막 날", deadline ? `${monthDayWeek(deadline)}까지, 달력에 넣기` : untold ? `받고 7일. AI의 답 ${untold.toLocaleString("ko-KR")}개에 한 번도 없던 말` : "받은 날부터 7일, 달력에 넣기"],
    ...(checks > 0 ? ([["checks", "켜기 전에 볼 것", `AI들이 확인하라고 한 말 ${checks}가지`]] as [Part, string, string][]) : []),
    ["decide", "판매자에게 보낼 반품 글", `그대로 복사, ${SHOPS.slice(0, 3).map((x) => x.name).join(" · ")} 등 주문 목록 ${SHOPS.length}곳`],
  ];
  return (
    <section className={s.face} aria-labelledby="packing">
      <div className={s.slip}>
        <h2 id="packing">이 상자 안에 든 것</h2>
        <ol>
          {rows.map(([part, name, note]) => (
            <li key={part}>
              <button type="button" onClick={() => onGo(part)}>
                <b>{name}</b>
                <span>{note}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};
