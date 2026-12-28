import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Going } from "@/components/Going";
import { Q } from "@/components/Q";
import { Shell } from "@/components/Shell";
import s from "@/components/pages.module.css";
import { AI } from "@/lib/daman/ai";
import { lineOf } from "@/lib/daman/asked";
import { monthDay } from "@/lib/dates";
import { goodsByKey } from "@/lib/goods";
import { rowsOf } from "@/lib/page-data";
import { genrank, shareCard, SITE } from "@/lib/site";
import { store } from "@/lib/store";

export const dynamicParams = false;
export const generateStaticParams = () => [...store().asked.keys()].map((slug) => ({ slug }));

export const generateMetadata = async ({ params }: PageProps<"/q/[slug]">): Promise<Metadata> => {
  const { slug } = await params;
  const asked = store().asked.get(slug);
  const goods = asked && goodsByKey(asked.goods);
  if (!asked || !goods) return {};
  const title = `“${asked.text}”라고 AI한테 물었다면`;
  const description = lineOf(asked, goods.name);
  return { title, description, alternates: { canonical: `/q/${slug}` }, openGraph: shareCard(`/q/${slug}`, title, description) };
};

const leftText = (left: number | null): string => (left === null ? "빈 스티커" : left === 0 ? "빼놓은 말 없음" : `빼놓은 말 ${left}장`);

const AskedPage = async ({ params }: PageProps<"/q/[slug]">) => {
  const { slug } = await params;
  const asked = store().asked.get(slug);
  const goods = asked && goodsByKey(asked.goods);
  if (!asked || !goods) notFound();
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE.name, item: SITE.url },
      { "@type": "ListItem", position: 2, name: goods.name, item: `${SITE.url}/k/${goods.key}` },
      { "@type": "ListItem", position: 3, name: asked.text, item: `${SITE.url}/q/${slug}` },
    ],
  };
  return (
    <Shell here="list">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <h1 className={s.ask}>
        “{asked.text}”
        <span>라고 물었다면</span>
      </h1>
      <p className={s.lede}>
        물어본 곳을 누르고 온 것을 고르세요. 그곳이 빼놓은 <Q>‘다만’부터</Q> 붙은 상자가 열립니다. <span className="whole">{monthDay(asked.week)}에</span> AI {asked.answers.length}곳이 이 질문에 답하면서 권한 {goods.name}입니다.{" "}
        <a className="whole" href={genrank.question(slug)} target="_blank" rel="noopener">
          출처: GenRank.com
        </a>
      </p>

      <nav className={s.jump} aria-label="물어본 곳">
        {asked.answers.map(({ ai }) => (
          <a key={ai} href={`#${ai}`}>
            {AI[ai].name}
          </a>
        ))}
      </nav>

      <p className={s.hint}>
        빈 스티커는 어느 곳도 또렷한 <Q>‘다만’을</Q> 적지 않은 제품입니다. 흠이 없다는 뜻은 아닙니다.
      </p>

      {asked.answers.map(({ ai }) => {
        const { rows, others } = rowsOf(asked, ai);
        const all = rows.length + others.length;
        const short = rows.filter((r) => r.left).length;
        return (
          <section key={ai} id={ai} className={`${s.part} ${s.split}`}>
            <div>
              <h2>{AI[ai].name}</h2>
              <p>
                {all}개를 권했습니다.{" "}
                {short > 0 ? (
                  <>
                    {short === all ? "모두에" : `그 가운데 ${short}개에는`} 빼놓은 <Q>‘다만’이</Q> 있습니다.
                  </>
                ) : (
                  <>
                    빼놓은 <Q>‘다만’을</Q> 찾은 것은 없습니다.
                  </>
                )}
              </p>
            </div>
            <div className={s.paper}>
              {rows.length > 0 && (
                <ul className={s.quiet}>
                  {rows.map((row) => (
                    <li key={row.slug}>
                      <Link href={`/b/${encodeURIComponent(row.slug)}?ai=${ai}`} prefetch={false}>
                        <b>{row.name}</b>
                        <span data-left={row.left ? true : undefined}>{leftText(row.left)}</span>
                        <Going />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {others.length > 0 && (
                <p className={s.rest}>
                  {others.join(", ")}도 권했지만, 권한 횟수가 적어 아직 상자가 없습니다.{" "}
                  <Link href={`/b/any--${goods.key}?ai=${ai}`} prefetch={false}>
                    반품 날짜만 셈해 보기
                  </Link>
                </p>
              )}
            </div>
          </section>
        );
      })}

      <p className={s.other}>
        질문이 달랐나요? <Link href={`/k/${goods.key}`}>{goods.name} 모두 보기</Link>
      </p>
    </Shell>
  );
};
export default AskedPage;
