// 첫 화면 아래, 상자의 앞면. 답을 모아 세어 보고서야 안 것 하나를 스티커 열 장으로 보여 준다.

import Link from "next/link";
import { BIG } from "@/lib/big";
import { AI, AI_IDS } from "@/lib/daman/ai";
import { dotted } from "@/lib/dates";
import { atLeast, ofTen, quietOnSearch, silenceOf } from "@/lib/silence";
import { genrank } from "@/lib/site";
import { store } from "@/lib/store";
import { inTen } from "@/lib/words";
import s from "./found.module.css";
import { Q } from "./Q";

/** 말이 적힌 스티커가 놓이는 차례 — 한쪽에 몰리면 막대그래프로 읽힌다 */
const PLACES = [1, 8, 4, 5, 3, 7, 0, 9, 2, 6];

export const Found = () => {
  const { facts } = store();
  if (facts.picks === 0) return null;
  const blank = ofTen(facts.silent / facts.picks);
  const said = new Set(PLACES.slice(0, 10 - blank));
  const n = (v: number) => v.toLocaleString("ko-KR");
  const last = facts.weeks[0]!;
  const first = facts.weeks.at(-1)!;
  const search = quietOnSearch(silenceOf(facts));
  return (
    <section className={s.face} aria-labelledby="found">
      <div className={s.in}>
        <div className={s.ten} role="img" aria-label={`스티커 열 장 가운데 ${blank}장이 빈칸`}>
          {PLACES.map((_, i) => (
            <span key={i} data-said={said.has(i)}>
              {said.has(i) && BIG.but}
            </span>
          ))}
        </div>
        <div className={s.words}>
          <h2 id="found">
            AI가 제품을 권한 {n(facts.picks)}번 가운데 적어도 <em>{n(atLeast(facts.silent))}</em>번은 <Q>‘다만’이</Q> 한마디도 없었습니다.
          </h2>
          <p>
            {inTen(blank)}입니다. {first === last ? `${dotted(last)}에 잰` : `${dotted(first)}부터 ${dotted(last)}까지 잰`} AI {AI_IDS.length}곳의 답 {n(facts.answers)}개에서 셌습니다.
          </p>
          {search.length > 0 && (
            <p>
              검색 결과 맨 위에 뜨는 답은 더했습니다. {search.map((x) => `${AI[x.ai].name}${AI[x.ai].josa} ${inTen(ofTen(x.rate))}`).join(", ")}입니다.
            </p>
          )}
          <p className={s.links}>
            <Link href="/how">무엇을 어떻게 셌나</Link>
            <a href={genrank.home} target="_blank" rel="noopener">
              출처: GenRank.com
            </a>
          </p>
        </div>
      </div>
    </section>
  );
};
