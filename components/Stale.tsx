"use client";

// 새 답을 아흐레 넘게 못 받아 왔으면, 붙어 있는 말이 언제까지 잰 것인지 적는다.

import { type Day, isStale } from "@/lib/dates";
import { TROUBLE } from "@/lib/trouble";
import { useToday } from "./browser";
import s from "./pages.module.css";

export const Stale = ({ week }: { week: Day | undefined }) => {
  const today = useToday();
  if (!week || !today || !isStale(week, today)) return null;
  return (
    <p className={s.stale} role="status">
      {TROUBLE.stale(week)}
    </p>
  );
};
