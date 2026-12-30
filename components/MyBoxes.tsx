"use client";

import Link from "next/link";
import { BIG } from "@/lib/big";
import { AI } from "@/lib/daman/ai";
import { type Day, isStale, monthDay } from "@/lib/dates";
import type { IndexFile } from "@/lib/index-file";
import { leftUntil, returnDeadline } from "@/lib/law/deadline";
import { dropSaved } from "@/lib/saved";
import { TROUBLE } from "@/lib/trouble";
import { useSaved, useToday, writeSaved } from "./browser";
import { Going } from "./Going";
import s from "./my.module.css";
import p from "./pages.module.css";
import { Q } from "./Q";
import type { Load } from "./useFile";
import { useIndex } from "./useIndex";

/** 새로 붙은 말을 찾아봤나 — 찾는 중인 것과 못 찾은 것과 없는 것은 다르다 */
const News = ({ load, today, fresh, onAgain }: { load: Load<IndexFile>; today: Day; fresh: number; onAgain: () => void }) => {
  if (load.state === "error") {
    return (
      <p className={s.news} role="alert">
        {TROUBLE.newsFail}{" "}
        <button type="button" onClick={onAgain}>
          {TROUBLE.newsAgain}
        </button>
      </p>
    );
  }
  return (
    <p className={s.news} role="status">
      {load.state !== "ready" ? (
        load.state === "slow" ? TROUBLE.slow : TROUBLE.newsWait
      ) : isStale(load.file.week, today) ? (
        TROUBLE.newsStale(load.file.week)
      ) : fresh > 0 ? (
        <>
          새로 붙은 <Q>‘다만’이</Q> {fresh}장 있습니다.
        </>
      ) : (
        TROUBLE.noNews(load.file.week)
      )}
    </p>
  );
};

/** 뜯은 상자를 쌓아 둔 자리. 새로 붙은 말의 수는 목록 자료와 견줘 센다. */
export const MyBoxes = () => {
  const saved = useSaved();
  const today = useToday();
  const [load, again] = useIndex();

  if (!saved || !today) return <p className={p.lede}>상자를 꺼내는 중입니다.</p>;
  if (saved.length === 0) {
    return (
      <div className={p.empty}>
        <p>{TROUBLE.noBoxes}</p>
        <Link href="/" className={p.go}>
          상자 보러 가기
        </Link>
      </div>
    );
  }
  const file = load.state === "ready" ? load.file : null;
  const freshOf = (slug: string, since: string): number => file?.boxes.find((x) => x.s === slug)?.f.filter((week) => week > since).length ?? 0;
  return (
    <>
      <p className={p.lede}>이 브라우저에만 적어 둔 것입니다. 다른 기기에서는 보이지 않습니다.</p>
      <News load={load} today={today} fresh={saved.reduce((n, b) => n + freshOf(b.slug, b.week), 0)} onAgain={again} />
      <ul className={s.pile}>
        {saved.map((b) => {
          const due = b.day ? returnDeadline(b.day) : null;
          const left = due ? leftUntil(due.day, today) : null;
          const fresh = freshOf(b.slug, b.week);
          const to = `/b/${encodeURIComponent(b.slug)}?${new URLSearchParams({ ai: b.ai ?? "none", ...(b.day ? { d: b.day } : {}) })}`;
          return (
            <li key={b.slug} data-over={left?.state === "over"}>
              <Link href={to}>
                <b>{b.name}</b>
                <span>
                  {b.ai ? `${AI[b.ai].name}에게 물어봄` : "물어본 곳 모름"}
                  {b.decided === "back" ? " · 돌려보내기로 함" : b.decided === "keep" ? " · 쓰기로 함" : ""}
                </span>
                {due && left && (
                  <span className={s.due}>
                    {left.state === "over" ? `반품은 ${monthDay(due.day)}까지였습니다` : left.state === "last" ? "반품은 오늘까지" : `반품은 ${monthDay(due.day)}까지, ${left.days}일 남음`}
                  </span>
                )}
                <Going />
                {fresh > 0 && (
                  <strong className={s.fresh}>
                    {BIG.but}
                    <small>새로 {fresh}장</small>
                  </strong>
                )}
              </Link>
              <button type="button" onClick={() => writeSaved((all) => dropSaved(all, b.slug))} aria-label={`${b.name} 치우기`}>
                치우기
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
};
