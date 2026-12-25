"use client";

// 화면이 멈췄을 때. app/error.tsx 와 app/global-error.tsx 가 같이 쓴다.

import { TROUBLE } from "@/lib/trouble";
import s from "./pages.module.css";

export const Broken = ({ onAgain }: { onAgain: () => void }) => (
  <div className={s.shell}>
    <main id="main" className={s.main}>
      <h1 className={s.name}>상자를 열다가 멈췄습니다</h1>
      <p className={s.lede}>{TROUBLE.broken}</p>
      <p className={s.choices}>
        <button type="button" className={s.go} onClick={onAgain}>
          다시 해 보기
        </button>
        {/* 멈춘 화면을 버리고 새로 받는다 */}
        <button type="button" className={s.go} onClick={() => window.location.assign(new URL("/", window.location.href))}>
          처음으로
        </button>
      </p>
    </main>
  </div>
);
