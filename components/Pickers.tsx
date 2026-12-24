"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { AI, AI_IDS, type AiId } from "@/lib/daman/ai";
import type { Box } from "@/lib/daman/box";
import { addDays, type Day, isDay, monthDayWeek } from "@/lib/dates";
import { GROUPS, type GroupId } from "@/lib/goods";
import { type IndexFile, narrow } from "@/lib/index-file";
import s from "./pickers.module.css";

/** 송장 칸을 누르면 아래에서 올라오는 종이 한 장 */
const Sheet = ({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    // 떼어 낼 때 close() 를 부르지 않는다 — 닫힘 알림이 늦게 와서 막 연 창까지 닫는다
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={s.sheet}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className={s.paper}>
        <header className={s.top}>
          <h2 id={id}>{title}</h2>
          <button type="button" onClick={onClose}>
            닫기
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
};

export const AiPicker = ({ box, ai, onPick, onClose }: { box: Box; ai: AiId | null; onPick: (ai: AiId | null) => void; onClose: () => void }) => (
  <Sheet title="어느 AI한테 물어봤나요?" onClose={onClose}>
    <ul className={s.choices}>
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
        <button type="button" aria-pressed={ai === null} onClick={() => onPick(null)}>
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

type Load = { state: "loading" | "slow" | "error" } | { state: "ready"; file: IndexFile };

let kept: IndexFile | null = null;

export const useIndex = (): [Load, () => void] => {
  const [load, setLoad] = useState<Load>(kept ? { state: "ready", file: kept } : { state: "loading" });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (kept) return;
    const stop = new AbortController();
    const slow = setTimeout(() => setLoad((l) => (l.state === "loading" ? { state: "slow" } : l)), 4_000);
    fetch("/data/index.json", { signal: stop.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<IndexFile>;
      })
      .then((file) => {
        kept = file;
        setLoad({ state: "ready", file });
      })
      .catch(() => {
        if (!stop.signal.aborted) setLoad({ state: "error" });
      })
      .finally(() => clearTimeout(slow));
    return () => {
      stop.abort();
      clearTimeout(slow);
    };
  }, [turn]);
  const again = useCallback(() => {
    setLoad({ state: "loading" });
    setTurn((n) => n + 1);
  }, []);
  return [load, again];
};

export const GoodsPicker = ({ goods, query, onClose }: { goods: string; query: string; onClose: () => void }) => {
  const [load, again] = useIndex();
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState<string | null>(goods);
  const router = useRouter();

  const go = (path: string) => {
    onClose();
    router.push(path);
  };

  let body: ReactNode;
  if (load.state === "error") {
    body = (
      <div className={s.state} role="alert">
        <p>물건 목록을 가져오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.</p>
        <button type="button" onClick={again}>
          다시 가져오기
        </button>
      </div>
    );
  } else if (load.state !== "ready") {
    body = (
      <p className={s.state} role="status">
        {load.state === "slow" ? "연결이 느립니다. 조금만 더 기다려 주세요." : "물건 목록을 가져오는 중입니다."}
      </p>
    );
  } else {
    const { file } = load;
    const found = typed.trim() ? narrow(file, typed) : null;
    const groups = Object.entries(GROUPS) as [GroupId, string][];
    body = found ? (
      found.length > 0 ? (
        <ul className={s.products}>
          {found.slice(0, 60).map((b) => (
            <li key={b.s}>
              <button type="button" onClick={() => go(`/b/${b.s}${query}`)}>
                {b.n}
                <span>{b.f.length > 0 ? `${b.f.length}장` : "빈칸"}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.state}>
          ‘{typed.trim()}’에 맞는 제품이 없습니다. 이름을 줄여 보거나, 글자를 지우고 물건 종류에서 골라 보세요.
        </p>
      )
    ) : (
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
                        <button type="button" onClick={() => go(`/b/${b.s}${query}`)}>
                          {b.n}
                          <span>{b.f.length > 0 ? `${b.f.length}장` : "빈칸"}</span>
                        </button>
                      </li>
                    ))}
                  <li>
                    <button type="button" className={s.none} onClick={() => go(`/b/any--${shown.key}${query}`)}>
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
  }

  return (
    <Sheet title="무엇이 왔나요?" onClose={onClose}>
      <label className={s.find}>
        <span>이름으로 좁히기</span>
        <input type="text" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="상자에 적힌 모델 이름" autoComplete="off" enterKeyHint="done" />
      </label>
      {body}
    </Sheet>
  );
};
