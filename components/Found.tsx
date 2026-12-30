// 첫 화면 아래, 상자의 앞면에 붙은 종이. 답을 모아 세어 보고서야 안 것 셋 — 하나하나 그림이 있고, 센 방법과 문장은 /how 에 있다.

import Link from "next/link";
import { Fragment } from "react";
import { BIG } from "@/lib/big";
import { AI, AI_IDS } from "@/lib/daman/ai";
import { dotted, monthDay } from "@/lib/dates";
import { atLeast, ofTen, quietOnSearch, silenceOf } from "@/lib/silence";
import { genrank } from "@/lib/site";
import { store } from "@/lib/store";
import { inTen } from "@/lib/words";
import { Field } from "./Field";
import s from "./found.module.css";
import { OutLink } from "./Marks";
import { Q } from "./Q";
import { Words } from "./Words";

/** 말이 적힌 스티커가 놓이는 차례 — 한쪽에 몰리면 막대그래프로 읽힌다 */
const PLACES = [1, 8, 4, 5, 3, 7, 0, 9, 2, 6];

export const Found = () => {
  const { facts, asked, told, boxes } = store();
  const { back, again, forgot } = facts;
  if (facts.picks === 0) return null;
  const blank = ofTen(facts.silent / facts.picks);
  const said = new Set(PLACES.slice(0, 10 - blank));
  const n = (v: number) => v.toLocaleString("ko-KR");
  const last = facts.weeks[0]!;
  const first = facts.weeks.at(-1)!;
  const search = quietOnSearch(silenceOf(facts));
  const lost = forgot[0];
  return (
    <section className={s.face} aria-labelledby="found" data-outer>
      <div className={s.sheet}>
        <header>
          <h2 id="found">답 {n(back.answers)}개를 세어 보고 안 것</h2>
          <p>
            {first === last ? `${dotted(last)}에` : `${dotted(first)}부터 ${dotted(last)}까지`} AI {AI_IDS.length}곳
          </p>
        </header>

        <div className={s.grid}>
          <div className={s.lead}>
            <h3>
              AI가 제품을 권한 <span className="whole">답 {n(back.answers)}개</span> 가운데, 받고 <span className="whole">7일 안에</span> 돌려보낼 수 있다고 <span className="whole">알려 준</span> 답은{" "}
              {back.seven === 0 ? (
                <em className="whole">하나도 없었습니다.</em>
              ) : (
                <>
                  <em>{n(back.seven)}</em>개였습니다.
                </>
              )}
            </h3>
            <p>
              반품 이야기를 꺼낸 답이 {n(back.said)}개뿐이고, 대부분 조건을 확인하라는 말이었습니다. 골라 달라고만 물었으니 AI 탓은 아닙니다. 그래서 반품 마감은 이 상자가 셈합니다.
            </p>
            <p>
              <Link className={s.go} href="/how#back">
                그 답 {n(back.said)}개 다 읽기
              </Link>
            </p>
          </div>
          <Field answers={back.answers} told={told} seven={back.seven} />

          {again.gone > 0 && (
            <div className={s.fact}>
              <h3>
                같은 AI가 한 주 뒤 같은 제품을 <span className="whole">또 권할 때,</span> {n(again.cases)}번 가운데 적어도 <em>{n(atLeast(again.gone))}번</em>은 지난번에 한 <Q>‘다만’이</Q> 사라졌습니다.
              </h3>
              {lost && (
                <div className={s.weeks}>
                  <p>{boxes.has(lost.slug) ? <Link href={`/b/${encodeURIComponent(lost.slug)}?ai=${lost.ai}`}>{lost.name}</Link> : lost.name}</p>
                  <div data-said="true">
                    <b>
                      {monthDay(lost.week)} {AI[lost.ai].name}
                    </b>
                    <span>
                      “<Words>{lost.quote}</Words>”
                    </span>
                  </div>
                  <div data-said="false">
                    <b>
                      {monthDay(lost.next)} {AI[lost.ai].name}
                    </b>
                    <span>또 권하면서 이 말은 없었습니다</span>
                  </div>
                  <p>
                    <a href={genrank.answers(lost.q)} target="_blank" rel="noopener">
                      GenRank.com에서 이 질문의 답 보기
                      <OutLink />
                    </a>
                  </p>
                </div>
              )}
              <p>그래서 언제 물었느냐에 따라 듣는 말이 달라집니다. 받은 답을 그대로 붙여 넣으면 그 답에 빠진 말만 골라 드립니다.</p>
            </div>
          )}
          <div className={s.fact}>
            <h3>
              AI가 제품을 권한 {n(facts.picks)}번 가운데 적어도 <em>{n(atLeast(facts.silent))}번</em>은 <Q>‘다만’이</Q> 한마디도 없었습니다.
            </h3>
            <div className={s.ten} role="img" aria-label={`스티커 열 장 가운데 ${blank}장이 빈칸`}>
              {PLACES.map((_, i) => (
                <span key={i} data-said={said.has(i)}>
                  {said.has(i) && BIG.but}
                </span>
              ))}
            </div>
            <p>
              {inTen(blank)}입니다.
              {search.length > 0 && (
                <>
                  {" "}
                  검색 결과 맨 위에 뜨는 답은 더했습니다.{" "}
                  {search.map((x, i) => (
                    <Fragment key={x.ai}>
                      {i > 0 && ", "}
                      <span className="whole">
                        {AI[x.ai].name}
                        {AI[x.ai].josa}
                      </span>{" "}
                      {inTen(ofTen(x.rate))}
                    </Fragment>
                  ))}
                  입니다.
                </>
              )}
            </p>
          </div>
        </div>

        <footer>
          <Link href="/how">무엇을 어떻게 셌나</Link>
          <a href={genrank.home} target="_blank" rel="noopener">
            출처: GenRank.com
          </a>
          <Link href="/how#asked">읽은 질문 {asked.size}개</Link>
        </footer>
      </div>
    </section>
  );
};
