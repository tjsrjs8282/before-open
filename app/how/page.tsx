import type { Metadata } from "next";
import Link from "next/link";
import { OutLink } from "@/components/Marks";
import { Q } from "@/components/Q";
import { Shell } from "@/components/Shell";
import s from "@/components/pages.module.css";
import { AI, AI_IDS } from "@/lib/daman/ai";
import { dotted, monthDay } from "@/lib/dates";
import { GOODS, type GroupId, GROUPS } from "@/lib/goods";
import { LAW, LAW_CHECKED } from "@/lib/law/articles";
import { atLeast, ofTen, quietOnSearch, silenceOf } from "@/lib/silence";
import { genrank, REPO, shareCard } from "@/lib/site";
import { droppedCount, store } from "@/lib/store";

const about = "AI 여섯 곳의 답에서 ‘다만’을 골라내는 규칙, 센 숫자, 반품 날짜를 셈하는 법, 그리고 이 숫자가 말하지 않는 것.";
export const metadata: Metadata = {
  title: "무엇을 어떻게 셌나",
  description: about,
  alternates: { canonical: "/how" },
  openGraph: shareCard("/how", "무엇을 어떻게 셌나", about, "/opengraph-image"),
};

/** 규칙을 맞춰 본 기록 — 만들 때 보지 않은 주를 마지막에 한 번 읽었다 */
const CHECKED = { week: "2026-10-25", read: 135, right: 130, until: "2026-12-20", unsaid: 45, silent: 36, off: 1 };

const n = (v: number) => v.toLocaleString("ko-KR");
const share = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

const How = () => {
  const { facts, boxes, asked } = store();
  const last = facts.weeks[0];
  const first = facts.weeks.at(-1);
  const places = silenceOf(facts);
  const dropped = droppedCount();
  return (
    <Shell here="how">
      <h1 className={s.name}>무엇을 어떻게 셌나</h1>
      <p className={s.lede}>
        {first && last && first !== last ? `${dotted(first)}부터 ${dotted(last)}까지 ${facts.weeks.length}주` : last ? `${dotted(last)}에 잰 한 주` : ""} 동안 AI {AI_IDS.length}곳이 물건을 권한 답 {n(facts.answers)}개를 읽었습니다.{" "}
        <a href="#asked">출처: GenRank.com의 질문 {asked.size}개</a>
      </p>

      <div className={`${s.part} ${s.facts}`}>
        <section>
          <p className={s.fact}>
            AI가 제품을 권한 {n(facts.picks)}번 가운데 적어도 <em>{n(atLeast(facts.silent))}</em>번은 <Q>‘다만’이</Q> 한마디도 없었습니다.
          </p>
          <p className={s.why}>
            답 하나가 제품 하나를 권하면 한 번으로 셉니다. 전체의 {share(facts.silent, facts.picks)}%입니다. 또렷하지 않아도 흠을 건드린 말이 있으면 없었다고 세지 않고, 끝자리는 내려 적었습니다. 그래서 <Q>‘적어도’입니다.</Q>
          </p>
        </section>
        <section>
          <p className={s.fact}>
            {quietOnSearch(places).length > 0 ? (
              <>
                검색 결과 맨 위에 뜨는 답일수록 <Q>‘다만’이</Q> 없었습니다.
              </>
            ) : (
              <>
                <Q>‘다만’을</Q> 빼놓는 정도는 물어본 곳마다 다릅니다.
              </>
            )}
          </p>
          <p className={s.why}>빈 스티커가 <Q>‘다만’</Q> 없이 권한 몫입니다. 한 장이 열 번에 한 번입니다.</p>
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
        </section>
        {facts.uneven.boxes > 0 && (
          <section>
            <p className={s.fact}>
              두 곳 이상이 권했고 <Q>‘다만’이</Q> 적힌 제품 {n(facts.uneven.boxes)}개 가운데 <em>{n(facts.uneven.missed)}</em>개에는, 그 말을 하나도 하지 않고 권한 곳이 있습니다.
            </p>
            <p className={s.why}>그래서 어디에 물었느냐에 따라 듣는 말이 달라집니다. 상자마다 물어본 곳을 고르면 그곳이 빼놓은 말부터 붙습니다.</p>
          </section>
        )}
      </div>

      <section className={`${s.part} ${s.split}`}>
        <h2>‘다만’을 고르는 규칙</h2>
        <div>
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
          <div>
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
        <div>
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
        <div>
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
                      <a href={genrank.question(q.slug)} target="_blank" rel="noopener">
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
        <div>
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
          <p className={s.after}>
            조문은 {dotted(LAW_CHECKED)}에 국가법령정보센터 본문과 맞춰 보았습니다. 법률 상담이 아니며, 다툼이 생기면 1372 소비자상담센터에 물어보세요.
          </p>
        </div>
      </section>

      <section className={`${s.part} ${s.split}`}>
        <h2>이 숫자가 말하지 않는 것</h2>
        <div>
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
