import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { OutLink } from "@/components/Marks";
import { Q } from "@/components/Q";
import { Shell } from "@/components/Shell";
import s from "@/components/pages.module.css";
import { AI, AI_IDS } from "@/lib/daman/ai";
import type { Told } from "@/lib/daman/merge";
import { dotted, monthDay } from "@/lib/dates";
import { GOODS, goodsOf, type GroupId, GROUPS } from "@/lib/goods";
import { LAW, LAW_CHECKED } from "@/lib/law/articles";
import { atLeast, ofTen, quietOnSearch, silenceOf } from "@/lib/silence";
import { genrank, REPO, shareCard } from "@/lib/site";
import { droppedCount, store } from "@/lib/store";
import { inTen, pastText, sourceText } from "@/lib/words";

const about = "AI 여섯 곳의 답에서 ‘다만’과 반품 이야기를 골라내는 규칙, 센 숫자와 그 문장, 반품 날짜를 셈하는 법, 그리고 이 숫자가 말하지 않는 것.";
export const metadata: Metadata = {
  title: "무엇을 어떻게 셌나",
  description: about,
  alternates: { canonical: "/how" },
  openGraph: shareCard("/how", "무엇을 어떻게 셌나", about, "/opengraph-image"),
};

/** 규칙을 맞춰 본 기록 — 만들 때 보지 않은 주를 마지막에 한 번 읽었다 */
const CHECKED = { week: "2026-10-25", read: 135, right: 130, until: "2026-12-20", unsaid: 45, silent: 36, off: 1 };
/** 돌려보내는 이야기와, 한 주 뒤 사라진 말을 모두 읽어 본 기록 */
const READ = { until: "2026-12-27", lines: 108, from: 14, to: 365, gone: 212, wrong: 7 };

const n = (v: number) => v.toLocaleString("ko-KR");
const share = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/** 세어 보고 안 것 하나에 종이 한 장 — 그 말과, 센 방법과 문장 */
const Finding = ({ id, fact, children }: { id?: string; fact: ReactNode; children: ReactNode }) => (
  <section id={id} className={`${s.paper} ${s.finding}`}>
    <h2>{fact}</h2>
    <div>{children}</div>
  </section>
);

/** 돌려보내는 이야기를 꺼낸 답의 그 문장과, 물어본 질문이 있는 곳 */
const Told = ({ list }: { list: readonly Told[] }) => (
  <ul className={s.told}>
    {list.map((t) => (
      <li key={t.n}>
        <a href={genrank.answers(t.q)} target="_blank" rel="noopener">
          <b>“{t.quote}”</b>
          <span>
            {sourceText(t.ai, t.week)}, {goodsOf(t.q)?.name}
            <OutLink />
          </span>
        </a>
      </li>
    ))}
  </ul>
);

const How = () => {
  const { facts, boxes, asked, told } = store();
  const { back, again, forgot } = facts;
  const days = told.filter((t) => t.days);
  const rest = told.filter((t) => !t.days);
  const last = facts.weeks[0];
  const first = facts.weeks.at(-1);
  const places = silenceOf(facts);
  const search = quietOnSearch(places);
  const dropped = droppedCount();
  const past = last ? pastText([...told, ...forgot].map((t) => t.week), last) : "";
  return (
    <Shell here="how">
      <h1 className={s.name}>무엇을 어떻게 셌나</h1>
      <p className={s.lede}>
        {first && last && first !== last ? `${dotted(first)}부터 ${dotted(last)}까지 ${facts.weeks.length}주` : last ? `${dotted(last)}에 잰 한 주` : ""} 동안 AI {AI_IDS.length}곳이 물건을 권한 답 {n(facts.answers)}개를 읽었습니다.{" "}
        <a className="whole" href={genrank.home} target="_blank" rel="noopener">
          출처: GenRank.com
        </a>
        ,{" "}
        <a className="whole" href="#asked">
          읽은 질문 {asked.size}개
        </a>
      </p>

      <div className={s.facts}>
        <Finding
          id="back"
          fact={
            <>
              AI가 제품을 권한 <span className="whole">답 {n(back.answers)}개</span> 가운데, 받고 <span className="whole">7일 안에</span> 돌려보낼 수 있다고 <span className="whole">알려 준</span> 답은{" "}
              {back.seven === 0 ? <em className="whole">하나도 없었습니다.</em> : `${n(back.seven)}개였습니다.`}
            </>
          }
        >
          <p>
            반품, 환불, 교환, 청약철회, 돌려보내기, <span className="whole">써 보는 기간.</span> 답에서 이 말이 든 문장을 모두 건졌습니다. 건진 답은 {n(back.said)}개({((back.said / back.answers) * 100).toFixed(1)}%)이고, 며칠인지까지 적은 답은 {n(back.days)}개입니다. 부품을 갈아 끼우는 교환은 뺐습니다.
          </p>
          <p>골라 달라는 질문이었으니 AI가 틀린 답을 한 것은 아닙니다. 그 답만 읽고 사면 이 날짜를 모르는 채로 상자를 받는다는 뜻입니다.</p>
          {!facts.sample && (
            <p>
              {monthDay(READ.until)}에 잰 답까지는 건진 문장 {READ.lines}개를 모두 Claude로 하나씩 읽었습니다. 법이 정한 7일을 적은 것은 없었고, 며칠인지 적은 것은 모두 회사가 따로 주는 {READ.from}일에서 {READ.to}일짜리 체험이나 무료 반품 이야기였습니다.
            </p>
          )}
          <p>문장을 누르면 GenRank.com의 그 질문으로 갑니다.{past && ` ${past}`}</p>
          {days.length > 0 && (
            <details className={s.more}>
              <summary>며칠인지까지 적은 답 {n(days.length)}개</summary>
              <Told list={days} />
            </details>
          )}
          <details className={s.more}>
            <summary>
              {days.length > 0 ? "반품 이야기만 꺼낸 나머지" : "반품 이야기를 꺼낸 답"} {n(rest.length)}개
            </summary>
            <Told list={rest} />
          </details>
        </Finding>
        {again.gone > 0 && (
          <Finding
            id="again"
            fact={
              <>
                같은 AI가 한 주 뒤 같은 제품을 <span className="whole">또 권할 때,</span> {n(again.cases)}번 가운데 적어도 <em>{n(atLeast(again.gone))}번</em>은 지난번에 한 <Q>‘다만’이</Q> 사라졌습니다.
              </>
            }
          >
            <p>
              같은 질문에 같은 AI가 이레 간격으로 같은 제품을 권한 답끼리만 맞댔습니다. AI끼리 견준 것이 아닙니다. <Q>‘다만’</Q> 하나를 한 번으로 세고, 낱말 하나라도 겹치면 사라졌다고 하지 않았습니다. 다시 또렷이 말한 것이 {n(again.again)}번, 비슷하게만 건드린 것이 {n(again.cases - again.again - again.gone)}번입니다.
            </p>
            {!facts.sample && (
              <p>
                처음에는 {READ.gone}번으로 셌는데, 하나하나 읽어 보니 {READ.wrong}번은 말만 바꿔 다시 한 것이었습니다. <Q>‘크기와 가격이 부담’을</Q> ‘크고 비쌀 수 <Q>있어요’로</Q> 바꾼 식입니다. 그래서 규칙을 더 엄하게 고쳐 다시 셌습니다.
              </p>
            )}
            {forgot.length > 0 && (
              <ul className={s.quotes}>
                {forgot.map((f) => (
                  <li key={f.slug}>
                    <b>“{f.quote}”</b>
                    <a href={genrank.answers(f.q)} target="_blank" rel="noopener">
                      {sourceText(f.ai, f.week)}
                    </a>
                    . {monthDay(f.next)}에도 {boxes.has(f.slug) ? <Link href={`/b/${encodeURIComponent(f.slug)}?ai=${f.ai}`}>{f.name}</Link> : f.name}, 이 말은 없었습니다.
                  </li>
                ))}
              </ul>
            )}
          </Finding>
        )}
        <Finding
          fact={
            <>
              AI가 제품을 권한 {n(facts.picks)}번 가운데 적어도 <em>{n(atLeast(facts.silent))}번</em>은 <Q>‘다만’이</Q> 한마디도 없었습니다.
            </>
          }
        >
          <p>
            답 하나가 제품 하나를 권하면 한 번으로 셉니다. 전체의 {share(facts.silent, facts.picks)}%입니다. 또렷하지 않아도 흠을 건드린 말이 있으면 없었다고 세지 않고, 끝자리는 내려 적었습니다. 그래서 <Q>‘적어도’입니다.</Q>
          </p>
        </Finding>
        <Finding
          fact={
            search.length > 0 ? (
              <>
                검색 결과 맨 위에 뜨는 답일수록 <Q>‘다만’이</Q> 없었습니다.
              </>
            ) : (
              <>
                <Q>‘다만’을</Q> 빼놓는 정도는 물어본 곳마다 다릅니다.
              </>
            )
          }
        >
          {search.length > 0 && (
            <p>
              {search.map((x, i) => (
                <Fragment key={x.ai}>
                  {i > 0 && ", "}
                  {AI[x.ai].name}
                  {AI[x.ai].josa} {inTen(ofTen(x.rate))}
                </Fragment>
              ))}
              로 <Q>‘다만’</Q> 없이 권했습니다. 물어보지 않아도 검색하다가 저절로 읽게 되는 답입니다.
            </p>
          )}
          <details className={s.more}>
            <summary>물어본 곳마다 센 수</summary>
            <p>
              점선 칸이 <Q>‘다만’</Q> 없이 권한 몫입니다. 한 칸이 열 번에 한 번입니다.
            </p>
            <ul className={s.rates}>
              {places.map((x) => (
                <li key={x.ai}>
                  <b>{AI[x.ai].name}</b>
                  <span className={s.strip} aria-hidden="true">
                    {Array.from({ length: 10 }, (_, i) => (
                      <i key={i} data-said={i >= ofTen(x.rate)} />
                    ))}
                  </span>
                  <em>{share(x.silent, x.picks)}%</em>
                  <small>
                    권한 {n(x.picks)}번 가운데 {n(x.silent)}번
                  </small>
                </li>
              ))}
            </ul>
          </details>
        </Finding>
        {facts.uneven.boxes > 0 && (
          <Finding
            fact={
              <>
                두 곳 이상이 권했고 <Q>‘다만’이</Q> 적힌 제품 {n(facts.uneven.boxes)}개 가운데 <em>{n(facts.uneven.missed)}개</em>에는, 그 말을 하나도 하지 않고 권한 곳이 있습니다.
              </>
            }
          >
            <p>그래서 어디에 물었느냐에 따라 듣는 말이 달라집니다. 상자마다 물어본 곳을 고르면 그곳이 빼놓은 말부터 붙습니다.</p>
          </Finding>
        )}
      </div>

      <section className={`${s.part} ${s.split}`}>
        <h2>‘다만’을 고르는 규칙</h2>
        <div className={`${s.paper} ${s.text}`}>
          <p>
            답을 문장으로 나누고, 두 가지를 <Q>‘다만’으로</Q> 봅니다. ‘다만 · 하지만 · <Q>…지만’으로</Q> 앞말을 뒤집고 모자란 점을 말하는 문장과, ‘단점 · 아쉬운 점 · <Q>참고할 점’이라고</Q> 이름 붙인 칸에 적힌 문장입니다. ‘시끄럽지 <Q>않다’처럼</Q> 겉만 나쁜 말은 뺍니다.
          </p>
          <p>
            글을 새로 쓰지 않습니다. 인용은 AI가 쓴 글자 그대로이고, 앞 절을 덜어 냈으면 … 를 붙입니다. 어느 제품 이야기인지 분명하지 않은 말, 가격이 바뀔 수 있다는 안내, ‘A보다 <Q>무겁다’에서</Q> A를 두고 한 말은 붙이지 않습니다.
          </p>
          <p>
            ‘안 한 <Q>말’은</Q> 잰 주 동안 그 AI가 그 제품을 권한 답 어디에도 같은 이야기가 없었다는 뜻입니다. 스티커로 붙이지 않은 흐린 말까지 뒤져서, 비슷한 이야기를 건드렸으면 안 한 말로 치지 않습니다. 같은 이야기인지는 소음, 무게, 문턱, 카펫처럼 무엇에 대한 말인지로 가릅니다.
          </p>
          <p>
            세 번 이상 권해졌는데 또렷한 <Q>‘다만’을</Q> 찾지 못한 제품에는 빈 스티커를 붙입니다. 정말 한마디도 없던 제품은 아무도 적지 않았다고, 흐린 말이 섞인 제품은 또렷한 말을 찾지 못했다고 나눠 적습니다. 어느 쪽이든 흠이 없다는 뜻은 아닙니다.
          </p>
        </div>
      </section>

      {!facts.sample && (
        <section className={`${s.part} ${s.split}`}>
          <h2>얼마나 맞나</h2>
          <div className={`${s.paper} ${s.text}`}>
            <p>
              규칙을 거의 다 만든 뒤, 그때까지 한 번도 보지 않은 한 주({monthDay(CHECKED.week)})의 <Q>‘다만’</Q> {CHECKED.read}개를 Claude로 원문과 맞춰 읽었습니다. {CHECKED.right}개({share(CHECKED.right, CHECKED.read)}%)가 그 제품의 모자란 점을 말한 것이 맞았습니다. 나머지는 다른 제품 이야기이거나 흠이라고 보기 어려운 말이었습니다.
            </p>
            <p>
              거꾸로 없다고 한 것도 맞춰 봤습니다. ‘안 한 <Q>말’</Q> {CHECKED.unsaid}개와 <Q>‘다만’이</Q> 한마디도 없었다고 센 {CHECKED.silent}번을 아무렇게나 골라 답 전문에서 찾았더니, 어긋난 것은 {CHECKED.off}번이었습니다. 제품 묶음 전체에 붙은 주의를 놓친 것입니다.
            </p>
            <p>
              {monthDay(CHECKED.until)}에 잰 답까지는 뽑은 말을 모두 Claude로 한 번씩 읽어, 맞지 않는 {n(dropped)}개를 뺐습니다. 뺀 문장과 까닭은{" "}
              <a href={`${REPO}/blob/main/data/dropped.json`} target="_blank" rel="noopener">
                저장소
              </a>
              에 있습니다. 그 뒤에 담기는 주는 규칙만 거칩니다. 잘못 붙은 말을 보면{" "}
              <a href={`${REPO}/issues`} target="_blank" rel="noopener">
                깃허브에 남겨 주세요
              </a>
              .
            </p>
          </div>
        </section>
      )}

      <section className={`${s.part} ${s.split}`}>
        <h2>누구에게 언제 물었나</h2>
        <div className={`${s.paper} ${s.text}`}>
          <p>
            {AI_IDS.map((id) => AI[id].name).join(", ")}입니다. GenRank.com이 일요일마다 이 여섯 곳에 한국어로 같은 질문을 하고 답을 남깁니다. 여기서는 그 가운데 택배로 오는 물건 {GOODS.length}가지에 대한 답만 씁니다. 약과 건강기능식품, 먹을 것은 다루지 않습니다.
          </p>
          <p>
            지금 담긴 것은 {last ? `${monthDay(last)}에 잰 답까지` : "아직 없습니다"}이고, 제품은 {n(boxes.size)}개입니다. 새 주를 다 재면 저절로 새 답이 더해집니다. 11월까지는 구글 AI 모드와 코파일럿에도 물었지만, 지금은 묻지 않아 넣지 않았습니다.
          </p>
        </div>
      </section>

      <section id="asked" className={`${s.part} ${s.split}`}>
        <div>
          <h2>읽은 질문 {asked.size}개</h2>
          <p>누르면 그 질문에 AI마다 뭐라고 답했는지 GenRank.com에서 원문을 봅니다.</p>
        </div>
        <div className={s.paper}>
          {(Object.keys(GROUPS) as GroupId[]).map((group) => {
            const list = GOODS.filter((g) => g.group === group).flatMap((g) => g.questions.flatMap((slug) => asked.get(slug) ?? []));
            if (list.length === 0) return null;
            return (
              <details key={group} className={s.more}>
                <summary>
                  {GROUPS[group]} {list.length}개
                </summary>
                <ul className={s.asks}>
                  {list.map((q) => (
                    <li key={q.slug}>
                      <a href={genrank.answers(q.slug)} target="_blank" rel="noopener">
                        {q.text}
                        <OutLink />
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </section>

      <section className={`${s.part} ${s.split}`}>
        <h2>반품 날짜를 셈하는 법</h2>
        <div className={`${s.paper} ${s.text}`}>
          <p>
            받은 날은 빼고 7일을 셉니다. 마지막 날이 토요일이나 공휴일이면 다음 날로 밀립니다. 공휴일은 ‘관공서의 공휴일에 관한 <Q>규정’대로</Q> 대체공휴일까지 셈합니다. 임시공휴일이 새로 정해지면 하루 이틀 늦게 반영될 수 있습니다.
          </p>
          <ul className={s.quotes}>
            {[LAW.sevenDays, LAW.openIsFine, LAW.used, LAW.firstDay, LAW.lastDay].map((a) => (
              <li key={a.at}>
                <b>“{a.text}”</b>
                <a href={a.url} target="_blank" rel="noopener">
                  {a.at}
                </a>
              </li>
            ))}
          </ul>
          <p>
            조문은 {dotted(LAW_CHECKED)}에 국가법령정보센터 본문과 맞춰 보았습니다. 법률 상담이 아니며, 다툼이 생기면 1372 소비자상담센터에 물어보세요.
          </p>
        </div>
      </section>

      <section className={`${s.part} ${s.split}`}>
        <h2>이 숫자가 말하지 않는 것</h2>
        <div className={`${s.paper} ${s.text}`}>
          <p>제품이 좋다 나쁘다를 매긴 것이 아닙니다. <Q>‘다만’이</Q> 많은 제품은 여러 AI가 자세히 말한 제품일 때가 많습니다. AI가 한 말은 틀릴 수 있으니, 돈이 걸린 결정이면 원문과 제품 설명을 함께 보세요.</p>
          <p>
            <Link href="/k">물건 목록 보기</Link>
          </p>
        </div>
      </section>
    </Shell>
  );
};
export default How;
