"use client";

import Link from "next/link";
import s from "@/components/pages.module.css";

const Broken = ({ reset }: { error: Error; reset: () => void }) => (
  <div className={s.shell}>
    <main id="main" className={s.main}>
      <h1 className={s.name}>상자를 열다가 멈췄습니다</h1>
      <p className={s.lede}>잠깐의 문제일 수 있습니다. 다시 눌러도 같으면 처음으로 돌아가 주세요.</p>
      <p className={s.choices}>
        <button type="button" className={s.go} onClick={reset}>
          다시 해 보기
        </button>
        <Link href="/" className={s.go}>
          처음으로
        </Link>
      </p>
    </main>
  </div>
);
export default Broken;
