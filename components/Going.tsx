"use client";

// 목록에서 누른 줄 — 다음 화면이 늦게 오면 그 줄에 가져오는 중이라고, 더 늦으면 느리다고 적는다.

import { useLinkStatus } from "next/link";
import { SLOW_MS, SOON_MS, TROUBLE } from "@/lib/trouble";
import { useLate } from "./browser";
import s from "./pages.module.css";

export const Going = () => {
  const { pending } = useLinkStatus();
  const late = useLate(pending, SOON_MS);
  const slow = useLate(pending, SLOW_MS);
  return (
    <i role="status" className={s.going}>
      {slow ? TROUBLE.rowSlow : late && TROUBLE.rowWait}
    </i>
  );
};
