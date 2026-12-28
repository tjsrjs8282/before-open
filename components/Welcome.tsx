"use client";

// 상자를 뜯어 둔 사람이 다시 왔을 때 첫머리에 하는 말 — 새로 붙은 말이 있으면 그것을, 없으면 가장 가까운 반품 날짜를.
// 처음 온 사람에게 하는 두 줄과 같은 높이다. 늦게 바뀌어도 아래가 밀리지 않는다.

import Link from "next/link";
import { type Day, monthDayWeek } from "@/lib/dates";
import { leftUntil, returnDeadline } from "@/lib/law/deadline";
import type { SavedBox } from "@/lib/saved";
import s from "./parcel.module.css";
import { Q } from "./Q";
import { useIndex } from "./useIndex";

export const Welcome = ({ saved, today }: { saved: readonly SavedBox[]; today: Day }) => {
  const [load] = useIndex();
  // 돌려보냈거나 쓰기로 한 상자의 마감은 다시 말하지 않는다
  const waiting = saved.filter((b) => b.decided === null);
  const kept = saved.filter((b) => b.decided !== "back");
  const news = load.state === "ready" ? kept.map((b) => ({ b, n: load.file.boxes.find((x) => x.s === b.slug)?.f.filter((week) => week > b.week).length ?? 0 })).filter((x) => x.n > 0) : [];
  const near = waiting
    .flatMap((b) => (b.day ? [{ b, due: returnDeadline(b.day).day }] : []))
    .filter((x) => x.due >= today)
    .sort((x, y) => (x.due < y.due ? -1 : 1))[0];
  const left = near && leftUntil(near.due, today);
  const total = news.reduce((n, x) => n + x.n, 0);
  return (
    <Link href="/my" className={s.again}>
      {news.length > 0 ? (
        <>
          <span>{news.length === 1 ? `뜯어 둔 ${news[0]!.b.name}에` : `뜯어 둔 상자 ${news.length}개에`}</span>
          <span>
            <Q>‘다만’이</Q> 새로 {total}장 붙었습니다.
          </span>
        </>
      ) : near ? (
        <>
          <span>{near.b.name},</span>
          <span>{left?.state === "open" ? `반품은 ${monthDayWeek(near.due)}까지 ${left.days}일 남았습니다.` : "반품은 오늘 밤 12시까지입니다."}</span>
        </>
      ) : (
        <>
          <span>뜯어 둔 상자가 {saved.length}개 있습니다.</span>
          <span>
            새 <Q>‘다만’이</Q> 붙었는지 볼까요?
          </span>
        </>
      )}
    </Link>
  );
};
