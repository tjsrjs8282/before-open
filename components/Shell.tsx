// 목록 · 내 상자 · 센 방법 화면이 같이 쓰는 머리와 발.

import Link from "next/link";
import type { ReactNode } from "react";
import { BIG } from "@/lib/big";
import { monthDay } from "@/lib/dates";
import { REPO } from "@/lib/site";
import { store } from "@/lib/store";
import { goodsByKey } from "@/lib/goods";
import s from "./pages.module.css";

export const Shell = ({ children, here }: { children: ReactNode; here?: "list" | "my" | "how" }) => (
  <div className={s.shell}>
    <header className={s.head}>
      <Link href="/" className={s.word}>
        {BIG.name}
      </Link>
      <nav aria-label="다른 화면">
        <Link href="/k" aria-current={here === "list" ? "page" : undefined}>
          물건 목록
        </Link>
        <Link href="/my" aria-current={here === "my" ? "page" : undefined}>
          내 상자
        </Link>
      </nav>
    </header>
    <main id="main" className={s.main}>
      {children}
    </main>
    <Foot />
  </div>
);

/** wide: 상자 화면 밑에 놓일 때 — 넓은 화면에서 상자와 왼쪽 줄을 맞춘다 */
export const Foot = ({ wide = false }: { wide?: boolean }) => {
  const { kinds, facts, asked } = store();
  return (
    <footer className={s.foot} data-wide={wide}>
      <div className={s.footIn}>
        <h2>다른 물건도 봅니다</h2>
        <ul>
          {[...kinds.values()].map((k) => (
            <li key={k.key}>
              <Link href={`/k/${k.key}`}>{goodsByKey(k.key)?.name ?? k.key}</Link>
            </li>
          ))}
        </ul>
        <p>
          AI들이 한 말은 {facts.weeks[0] ? `${monthDay(facts.weeks[0])}까지 ` : ""}잰 답에서 글자 그대로 옮겼습니다. <Link href="/how#asked">출처: GenRank.com의 질문 {asked.size}개</Link>. 인용은 AI가 한 말이고 이 서비스의 의견이 아니며, 제품의 품질을 매긴 것도 아닙니다.
        </p>
        <p className={s.more}>
          <Link href="/how">무엇을 어떻게 셌나</Link>
          <a href={REPO} target="_blank" rel="noopener">
            깃허브에서 코드 보기
          </a>
        </p>
      </div>
    </footer>
  );
};
