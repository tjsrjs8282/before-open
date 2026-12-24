"use client";

import Link from "next/link";
import { BIG } from "@/lib/big";
import { AI } from "@/lib/daman/ai";
import { isStale, monthDay, monthDayWeek } from "@/lib/dates";
import { leftUntil, returnDeadline } from "@/lib/law/deadline";
import { dropSaved } from "@/lib/saved";
import { useSaved, useToday, writeSaved } from "./browser";
import s from "./my.module.css";
import p from "./pages.module.css";
import { useIndex } from "./Pickers";

/** 뜯은 상자를 쌓아 둔 자리. 새로 붙은 말의 수는 목록 자료와 견줘 센다. */
export const MyBoxes = () => {
  const saved = useSaved();
  const today = useToday();
  const [load, again] = useIndex();

  if (!saved || !today) return <p className={p.lede}>상자를 꺼내는 중입니다.</p>;
  if (saved.length === 0) {
    return (
      <div className={p.empty}>
        <p>아직 뜯은 상자가 없습니다. 상자를 뜯으면 여기에 저절로 쌓이고, 반품할 수 있는 날과 그 뒤에 새로 붙은 ‘다만’을 알려 드립니다.</p>
        <Link href="/" className={p.go}>
          상자 보러 가기
        </Link>
      </div>
    );
  }
  const file = load.state === "ready" ? load.file : null;
  return (
    <>
      <p className={p.lede}>이 브라우저에만 적어 둔 것입니다. 다른 기기에서는 보이지 않습니다.</p>
      {load.state === "error" && (
        <p className={s.warn} role="alert">
          새로 붙은 말이 있는지 확인하지 못했습니다.{" "}
          <button type="button" onClick={again}>
            다시 확인하기
          </button>
        </p>
      )}
      {file && isStale(file.week, today) && (
        <p className={s.warn} role="status">
          새로 잰 답을 아직 가져오지 못했습니다. {monthDay(file.week)}에 잰 답까지 보고 알려 드립니다.
        </p>
      )}
      <ul className={s.pile}>
        {saved.map((b) => {
          const due = b.day ? returnDeadline(b.day) : null;
          const left = due ? leftUntil(due.day, today) : null;
          const now = file?.boxes.find((x) => x.s === b.slug);
          const fresh = now ? now.f.filter((week) => week > b.week).length : 0;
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
                    {left.state === "over" ? `${monthDayWeek(due.day)}에 반품 날짜가 지났습니다` : left.state === "last" ? "오늘까지 반품할 수 있습니다" : `${monthDayWeek(due.day)}까지 반품할 수 있습니다`}
                  </span>
                )}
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
