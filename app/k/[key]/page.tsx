import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Going } from "@/components/Going";
import { TopicMark } from "@/components/Marks";
import { Q } from "@/components/Q";
import { Shell } from "@/components/Shell";
import s from "@/components/pages.module.css";
import { AI, type AiId } from "@/lib/daman/ai";
import { type Box, quietOf } from "@/lib/daman/box";
import { TOPICS } from "@/lib/daman/topics";
import { monthDay } from "@/lib/dates";
import { goodsByKey } from "@/lib/goods";
import { genrank, shareCard, SITE } from "@/lib/site";
import { store } from "@/lib/store";
import { josa, pastText, pickedText, sourceText } from "@/lib/words";

/** 누가 권했나 — 셋부터는 수로 */
const pickedBy = (box: Box): string => {
  const names = (Object.keys(box.picked) as AiId[]).map((ai) => AI[ai].name);
  return names.length > 2 ? `AI ${names.length}곳이` : josa(names.join(", "), "이", "가");
};

/** 빈칸인 제품은 많게는 백 개쯤이다 — 많이 권해진 것만 펴 두고 나머지는 접는다 */
const SHOWN = 12;
const QuietRow = ({ box }: { box: Box }) => (
  <li>
    <Link href={`/b/${encodeURIComponent(box.slug)}`} prefetch={false}>
      <b>{box.name}</b>
      <span>{pickedText(quietOf(box)!)} 권함</span>
      <Going />
    </Link>
  </li>
);

export const dynamicParams = false;
export const generateStaticParams = () => [...store().kinds.keys()].map((key) => ({ key }));

export const generateMetadata = async ({ params }: PageProps<"/k/[key]">): Promise<Metadata> => {
  const { key } = await params;
  const goods = goodsByKey(key);
  const kind = store().kinds.get(key);
  if (!goods || !kind) return {};
  const title = `${goods.name}, 뜯기 전에 볼 ‘다만’`;
  const description = `ChatGPT · Claude · Gemini · 네이버 · 구글의 AI가 ${josa(goods.name, "을", "를")} 권하면서 붙인 ‘다만’입니다. ${kind.boxes.length > 0 ? `제품 ${kind.boxes.length}개마다 물어본 AI가 빼놓은 말부터 볼 수 있습니다.` : "상자를 뜯기 전에 볼 말을 모았습니다."}`;
  return { title, description, alternates: { canonical: `/k/${key}` }, openGraph: shareCard(`/k/${key}`, title, description) };
};

const KindPage = async ({ params }: PageProps<"/k/[key]">) => {
  const { key } = await params;
  const { kinds, boxes, asked, facts } = store();
  const goods = goodsByKey(key);
  const kind = kinds.get(key);
  if (!goods || !kind) notFound();
  const mine = kind.boxes.map((slug) => boxes.get(slug)!);
  const quiet = kind.quiet.map((slug) => boxes.get(slug)!);
  const common = [...kind.damans.map((d) => d.lead), ...kind.checks];
  const past = facts.weeks[0] ? pastText(common.map((c) => c.week), facts.weeks[0]) : "";
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE.name, item: SITE.url },
      { "@type": "ListItem", position: 2, name: goods.name, item: `${SITE.url}/k/${key}` },
    ],
  };
  return (
    <Shell here="list">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <h1 className={s.name}>{goods.name}</h1>
      <p className={s.lede}>
        {mine.length > 0 ? (
          <>
            AI가 권한 {goods.name} 가운데 <Q>‘다만’이</Q> 붙은 제품 {mine.length}개입니다. 많이 권한 순서입니다. 온 것을 고르세요.
          </>
        ) : (
          `AI들이 ${josa(goods.name, "을", "를")} 권하면서 한 말입니다. 제품 이름을 분명히 댄 답이 없어, 물건 전체에 붙은 말만 모았습니다.`
        )}
      </p>

      {mine.length > 0 && (
        <div className={s.paper}>
          <ul className={s.rows}>
            {mine.map((b) => (
              <li key={b.slug}>
                <Link href={`/b/${encodeURIComponent(b.slug)}`} className={s.row}>
                  <span>
                    <b>{b.name}</b>
                    <small>{pickedBy(b)} 권함</small>
                    <Going />
                  </span>
                  <span className={s.minis} role="img" aria-label={`스티커 ${b.damans.length}장`}>
                    {b.damans.slice(0, 8).map((d) => (
                      <span key={d.id} className={s.mini}>
                        <TopicMark topic={d.topic} />
                        <small>{TOPICS[d.topic].label}</small>
                      </span>
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {quiet.length > 0 && (
        <section className={`${s.part} ${s.split}`}>
          <div>
            <h2>‘다만’ 칸이 빈 제품</h2>
            <p>세 번 이상 권해졌는데 또렷한 <Q>‘다만’을</Q> 찾지 못한 것입니다. 흠이 없다는 뜻은 아닙니다.</p>
          </div>
          <div className={s.paper}>
            <ul className={s.quiet}>
              {quiet.slice(0, SHOWN).map((b) => (
                <QuietRow key={b.slug} box={b} />
              ))}
            </ul>
            {quiet.length > SHOWN && (
              <details className={s.more}>
                <summary>나머지 {quiet.length - SHOWN}개 보기</summary>
                <ul className={s.quiet}>
                  {quiet.slice(SHOWN).map((b) => (
                    <QuietRow key={b.slug} box={b} />
                  ))}
                </ul>
              </details>
            )}
          </div>
        </section>
      )}

      <p className={s.other}>
        여기 없는 {josa(goods.name, "이", "가")} 왔나요?{" "}
        <Link href={`/b/any--${key}`} prefetch={false}>
          그래도 반품 날짜를 셈하고 뜯기 전에 볼 것을 봅니다
        </Link>
      </p>

      {common.length > 0 && (
        <section className={`${s.part} ${s.split}`}>
          <div>
            <h2>어느 {josa(goods.name, "이든", "든")} 뜯기 전에 볼 것</h2>
            <p>제품을 가리지 않고 AI들이 붙인 말입니다. 목록에 없는 제품이 왔을 때도 봅니다.{past && ` ${past}`}</p>
          </div>
          <ul className={`${s.quotes} ${s.paper}`}>
            {common.map((c) => (
              <li key={`${c.ai}${c.quote}`}>
                <b>
                  “{c.cut ? "… " : ""}
                  {c.quote}”
                </b>
                <a href={genrank.answers(c.q)} target="_blank" rel="noopener">
                  {sourceText(c.ai, c.week)}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${s.part} ${s.split}`}>
        <div>
          <h2>AI들에게 이렇게 물었습니다</h2>
          <p>물어본 말이 기억나면 누르세요. 그 말에 AI들이 권한 것 가운데 온 것을 찾습니다.</p>
        </div>
        <ul className={`${s.quotes} ${s.paper}`}>
          {kind.questions.map((q) => (
            <li key={q.slug}>
              <b>{asked.has(q.slug) ? <Link href={`/q/${q.slug}`}>{q.text}</Link> : q.text}</b>
              <a href={genrank.question(q.slug)} target="_blank" rel="noopener">
                {facts.weeks[0] ? `${monthDay(facts.weeks[0])}에 잰 답까지, ` : ""}출처: GenRank.com
              </a>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
};
export default KindPage;
