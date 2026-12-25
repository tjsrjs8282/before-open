"use client";

// 목록에서 누른 줄 — 다음 화면이 늦게 오면 그 줄에 가져오는 중이라고 적는다.

import { useLinkStatus } from "next/link";
import { SOON_MS } from "@/lib/trouble";
import { useLate } from "./browser";
import s from "./pages.module.css";

export const Going = () => {
  const late = useLate(useLinkStatus().pending, SOON_MS);
  return (
    <i role="status" className={s.going}>
      {late && "가져오는 중"}
    </i>
  );
};
