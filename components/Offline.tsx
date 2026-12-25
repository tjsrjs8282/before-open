"use client";

// 인터넷이 끊기면 어느 화면이든 맨 위에 띠를 두른다.
// 그사이에 고른 화면은 Next 가 붙들고 있다가 연결되면 이어서 연다(next.config.ts 의 useOffline).

import { useOffline } from "next/offline";
import { TROUBLE } from "@/lib/trouble";
import s from "./pages.module.css";

export const Offline = () => {
  const off = useOffline();
  return (
    <div role="status" className={s.offline}>
      {off && <p>{TROUBLE.offline}</p>}
    </div>
  );
};
