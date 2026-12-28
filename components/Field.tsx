// 읽은 답을 한 칸씩 늘어놓은 그림 — 돌려보내는 이야기를 꺼낸 답만 칠한다. 새 주의 답이 위에 온다.
// 칸 수천 개를 하나하나 그리지 않고 무늬 하나로 깔아, 문서가 무거워지지 않는다.

import type { Told } from "@/lib/daman/merge";
import s from "./found.module.css";

const COLS = 80;
const STEP = 7;
const CELL = 5;

export const Field = ({ answers, told, seven }: { answers: number; told: readonly Told[]; seven: number }) => {
  const rows = Math.ceil(answers / COLS);
  const rest = answers - (rows - 1) * COLS;
  const wide = COLS * STEP;
  const cells = (list: readonly Told[]) => list.map(({ n }) => `M${(n % COLS) * STEP - 1} ${Math.floor(n / COLS) * STEP - 1}h${STEP}v${STEP}h-${STEP}z`).join("");
  const n = (v: number) => v.toLocaleString("ko-KR");
  const days = told.filter((t) => t.days);
  return (
    <figure className={s.field}>
      <svg viewBox={`-1 -1 ${wide} ${rows * STEP}`} role="img" aria-label={`답 ${n(answers)}개를 한 칸씩 늘어놓은 그림. 반품 이야기를 꺼낸 ${told.length}칸만 칠해져 있다`}>
        <pattern id="answer" width={STEP} height={STEP} patternUnits="userSpaceOnUse">
          <path d={`M0 0h${CELL}v${CELL}H0z`} fill="#dcc399" />
        </pattern>
        <path d={`M0 0h${wide}v${(rows - 1) * STEP}H0zM0 ${(rows - 1) * STEP}h${rest * STEP}v${CELL}H0z`} fill="url(#answer)" />
        <path d={cells(told.filter((t) => !t.days))} data-told="said" />
        <path d={cells(days)} data-told="days" />
      </svg>
      <figcaption>
        <ul>
          <li data-told="all">
            AI가 제품을 권한 답 <b>{n(answers)}</b>
          </li>
          <li data-told="said">
            반품 이야기를 꺼낸 답 <b>{n(told.length)}</b>
          </li>
          <li data-told="days">
            그 가운데 며칠인지까지 적은 답 <b>{n(days.length)}</b>
          </li>
          <li data-told="seven">
            7일이라고 적은 답 <b>{n(seven)}</b>
          </li>
        </ul>
      </figcaption>
    </figure>
  );
};
