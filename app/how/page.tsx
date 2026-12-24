import type { Metadata } from "next";
import Link from "next/link";
import { Q } from "@/components/Q";
import { Shell } from "@/components/Shell";
import s from "@/components/pages.module.css";
import { AI, AI_IDS } from "@/lib/daman/ai";
import { dotted, monthDay } from "@/lib/dates";
import { GOODS } from "@/lib/goods";
import { LAW, LAW_CHECKED } from "@/lib/law/articles";
import { genrank, shareCard } from "@/lib/site";
import { store } from "@/lib/store";

const about = "AI 여섯 곳의 답에서 ‘다만’을 골라내는 규칙, 센 숫자, 반품 날짜를 셈하는 법, 그리고 이 숫자가 말하지 않는 것.";
export const metadata: Metadata = {
  title: "무엇을 어떻게 셌나",
  description: about,
  alternates: { canonical: "/how" },
  openGraph: shareCard("/how", "무엇을 어떻게 셌나", about, "/opengraph-image"),
};

const n = (v: number) => v.toLocaleString("ko-KR");
const share = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

const How = () => {
  const { facts, boxes } = store();
  const last = facts.weeks[0];
  const first = facts.weeks.at(-1);
  const silent = facts.picks - facts.withBut;
  return (
    <Shell here="how">
      <h1 className={s.name}>무엇을 어떻게 셌나</h1>
      <p className={s.lede}>
        {first && last && first !== last ? `${dotted(first)}부터 ${dotted(last)}까지 ${facts.weeks.length}주` : last ? `${dotted(last)}에 잰 한 주` : ""} 동안 AI {AI_IDS.length}곳이 물건을 권한 답 {n(facts.answers)}개를 읽었습니다.{" "}
        <a href={genrank.home} target="_blank" rel="noopener">
          출처: GenRank.com
        </a>
      </p>

      <div className={`${s.part} ${s.facts}`}>
        <section>
          <p className={s.fact}>
            AI가 제품을 권한 {n(facts.picks)}번 가운데 <em>{n(silent)}</em>번은 <Q>‘다만’이</Q> 한마디도 없었습니다.
          </p>
          <p className={s.why}>답 하나가 제품 하나를 권하면 한 번으로 셉니다. 전체의 {share(silent, facts.picks)}%입니다.</p>
        </section>
        <section>
          <p className={s.fact}>
            같은 질문에 두 곳 이상이 같은 제품을 권한 {n(facts.shared)}번 가운데 <em>{n(facts.split)}</em>번은, 누구는 <Q>‘다만’을</Q> 말하고 누구는 말하지 않았습니다.
          </p>
          <p className={s.why}>그래서 어디에 물었느냐에 따라 듣는 말이 달라집니다. {share(facts.split, facts.shared)}%입니다.</p>
        </section>
        {facts.topics.boxes > 0 && (
          <section>
            <p className={s.fact}>
              한 곳에만 물으면 평균 <em>{facts.topics.one.toFixed(1)}</em>가지, 모두 모으면 <em>{facts.topics.all.toFixed(1)}</em>가지를 듣습니다.
            </p>
            <p className={s.why}>두 곳 이상이 권했고 <Q>‘다만’이</Q> 하나라도 있는 제품 {n(facts.topics.boxes)}개의 평균입니다.</p>
          </section>
        )}
      </div>

      <section className={`${s.part} ${s.split}`}>
        <h2>‘다만’을 고르는 규칙</h2>
        <div>
          <p>
            답을 문장으로 나누고, 세 가지를 <Q>‘다만’으로</Q> 봅니다. ‘다만 · 단 · <Q>하지만’으로</Q> 앞말을 뒤집는 문장, ‘단점 · 아쉬운 점 · 참고할 점’ 칸에 적힌 문장, 그리고 ‘무겁다 · 시끄럽다 · <Q>부족하다’처럼</Q> 모자란 점을 말하는 문장입니다. ‘시끄럽지 <Q>않다’처럼</Q> 겉만 나쁜 말은 뺍니다.
          </p>
          <p>글을 새로 쓰지 않습니다. 인용은 AI가 쓴 글자 그대로이고, 앞 절을 덜어 냈으면 … 를 붙입니다. 어느 제품 이야기인지 분명하지 않으면 버리고, 가격이 바뀔 수 있다는 안내도 버립니다. ‘A보다 <Q>무겁다’는</Q> 말은 A에 붙이지 않습니다.</p>
          <p>‘안 한 <Q>말’은</Q> 잰 주 동안 그 AI가 그 제품을 권한 답 어디에도 같은 이야기가 없었다는 뜻입니다. 같은 이야기인지는 소음, 무게, 문턱, 카펫처럼 무엇에 대한 말인지로 가릅니다.</p>
          <p>세 번 이상 권해졌는데 <Q>‘다만’이</Q> 한 번도 없던 제품에는 빈 스티커를 붙입니다. 흠이 없다는 뜻이 아니라 아무도 적지 않았다는 뜻입니다.</p>
        </div>
      </section>

      <section className={`${s.part} ${s.split}`}>
        <h2>누구에게 언제 물었나</h2>
        <div>
          <p>
            {AI_IDS.map((id) => AI[id].name).join(", ")}입니다. GenRank.com이 일요일마다 이 여섯 곳에 한국어로 같은 질문을 하고 답을 남깁니다. 여기서는 그 가운데 택배로 오는 물건 {GOODS.length}가지에 대한 답만 씁니다. 약과 건강기능식품, 먹을 것은 다루지 않습니다.
          </p>
          <p>
            지금 담긴 것은 {last ? `${monthDay(last)}에 잰 답까지` : "아직 없습니다"}이고, 제품은 {n(boxes.size)}개입니다. 새 주를 다 재면 저절로 새 답으로 바뀝니다.
          </p>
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
