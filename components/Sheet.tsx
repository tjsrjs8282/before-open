"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";
import s from "./pickers.module.css";

/** 송장 칸을 누르면 아래에서 올라오는 종이 한 장 */
export const Sheet = ({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) => {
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
