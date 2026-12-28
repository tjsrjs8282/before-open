"use client";

import { useOffline } from "next/offline";
import { type ReactNode, useState } from "react";
import { AI, AI_IDS, type AiId } from "@/lib/daman/ai";
import type { Box } from "@/lib/daman/box";
import { addDays, type Day, isDay, monthDayWeek } from "@/lib/dates";
import { GROUPS, type GroupId } from "@/lib/goods";
import { narrow } from "@/lib/index-file";
import { TROUBLE } from "@/lib/trouble";
import s from "./pickers.module.css";
import { Sheet } from "./Sheet";
import { useIndex } from "./useIndex";

interface AiPickerProps {
  box: Box;
  ai: AiId | null;
  /** 지금 붙여 넣은 답과 견주고 있나 */
  given: boolean;
  onPick: (ai: AiId | null) => void;
  onPaste: () => void;
  onClose: () => void;
}

export const AiPicker = ({ box, ai, given, onPick, onPaste, onClose }: AiPickerProps) => (
  <Sheet title="어느 AI한테 물어봤나요?" onClose={onClose}>
    <ul className={s.choices}>
      <li>
        <button type="button" aria-pressed={given} onClick={onPaste}>
          <b>받은 답 붙여 넣기</b>
          <span>그 답에 빠진 말만</span>
        </button>
      </li>
      {AI_IDS.map((id) => {
        const n = box.picked[id]?.length ?? 0;
        return (
          <li key={id}>
            <button type="button" aria-pressed={ai === id} onClick={() => onPick(id)}>
              <b>{AI[id].name}</b>
              <span>{n > 0 ? `이 제품을 ${n}번 권했습니다` : "권한 기록이 없습니다"}</span>
            </button>
          </li>
        );
      })}
      <li>
        <button type="button" aria-pressed={ai === null && !given} onClick={() => onPick(null)}>
          <b>기억나지 않습니다</b>
          <span>모두 붙입니다</span>
        </button>
      </li>
    </ul>
  </Sheet>
);

export const DayPicker = ({ day, today, onPick, onClose }: { day: Day | null; today: Day; onPick: (day: Day) => void; onClose: () => void }) => {
  const names = ["오늘", "어제", "그제"];
  return (
    <Sheet title="언제 받았나요?" onClose={onClose}>
      <ul className={s.choices}>
        {Array.from({ length: 7 }, (_, i) => addDays(today, -i)).map((d, i) => (
          <li key={d}>
            <button type="button" aria-pressed={day === d} onClick={() => onPick(d)}>
              <b>{names[i] ?? `${i}일 전`}</b>
              <span>{monthDayWeek(d)}</span>
            </button>
          </li>
        ))}
      </ul>
      <label className={s.date}>
        다른 날
        <input type="date" defaultValue={day ?? today} max={addDays(today, 60)} onChange={(e) => isDay(e.target.value) && onPick(e.target.value)} />
      </label>
    </Sheet>
  );
};

interface GoodsPickerProps {
  goods: string;
  /** 고른 AI 와 받은 날 — 다음 상자까지 데려간다 */
  query: string;
  /** 돌려보낼 수 있는 마지막 날 — 찾는 물건이 없어도 이것은 알려 준다 */
  deadline: Day | null;
  onGo: (path: string, name: string) => void;
  onClose: () => void;
}

export const GoodsPicker = ({ goods, query, deadline, onGo, onClose }: GoodsPickerProps) => {
  const [load, again] = useIndex();
  const off = useOffline();
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState<string | null>(goods);

  let body: ReactNode;
  if (load.state === "error") {
    body = (
      <div className={s.state} role="alert">
        <p>{off ? TROUBLE.offlineList : TROUBLE.listFail}</p>
        <button type="button" onClick={again}>
          {TROUBLE.listAgain}
        </button>
      </div>
    );
  } else if (load.state !== "ready") {
    body = (
      <p className={s.state} role="status">
        {off ? TROUBLE.offlineList : load.state === "slow" ? TROUBLE.slow : TROUBLE.listWait}
      </p>
    );
  } else {
    const { file } = load;
    const found = typed.trim() ? narrow(file, typed) : null;
    const groups = Object.entries(GROUPS) as [GroupId, string][];
    const shelves = (
      <div className={s.shelves}>
        {groups.map(([id, name]) => {
          const kinds = file.goods.filter((g) => g.group === id);
          if (kinds.length === 0) return null;
          const shown = kinds.find((g) => g.key === open);
          return (
            <section key={id}>
              <h3>{name}</h3>
              <div className={s.kinds}>
                {kinds.map((g) => (
                  <button key={g.key} type="button" aria-expanded={open === g.key} onClick={() => setOpen(open === g.key ? null : g.key)}>
                    {g.name}
                  </button>
                ))}
              </div>
              {shown && (
                <ul className={s.products}>
                  {file.boxes
                    .filter((b) => b.g === shown.key)
                    .map((b) => (
                      <li key={b.s}>
                        <button type="button" onClick={() => onGo(`/b/${b.s}${query}`, b.n)}>
                          {b.n}
                          <span>{b.f.length > 0 ? `${b.f.length}장` : "빈 스티커"}</span>
                        </button>
                      </li>
                    ))}
                  <li>
                    <button type="button" className={s.none} onClick={() => onGo(`/b/any--${shown.key}${query}`, shown.name)}>
                      여기 없는 {shown.name}입니다
                    </button>
                  </li>
                </ul>
              )}
            </section>
          );
        })}
      </div>
    );
    body = !found ? (
      shelves
    ) : found.length > 0 ? (
      <ul className={s.products}>
        {found.slice(0, 60).map((b) => (
          <li key={b.s}>
            <button type="button" onClick={() => onGo(`/b/${b.s}${query}`, b.n)}>
              {b.n}
              <span>{b.f.length > 0 ? `${b.f.length}장` : "빈 스티커"}</span>
            </button>
          </li>
        ))}
      </ul>
    ) : (
      <>
        <div className={s.nothing}>
          <p role="status">{TROUBLE.noName(typed.trim())}</p>
          {deadline && <p>{TROUBLE.noNameDue(monthDayWeek(deadline))}</p>}
        </div>
        {shelves}
      </>
    );
  }

  const type = (now: string) => {
    setTyped(now);
    // 찾는 것이 없을 때 펴 보일 선반에는 지금 상자의 물건이 펼쳐져 있지 않게
    if (now.trim() && open === goods) setOpen(null);
  };

  return (
    <Sheet title="무엇이 왔나요?" onClose={onClose}>
      <label className={s.find}>
        <span>이름으로 좁히기</span>
        <input type="text" value={typed} onChange={(e) => type(e.target.value)} placeholder="상자에 적힌 모델 이름" autoComplete="off" enterKeyHint="done" />
      </label>
      {body}
    </Sheet>
  );
};
