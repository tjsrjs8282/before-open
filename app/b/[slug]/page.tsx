import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Parcel } from "@/components/Parcel";
import { Foot } from "@/components/Shell";
import { quietest, quietOf, viewFor } from "@/lib/daman/box";
import { TOPICS } from "@/lib/daman/topics";
import { goodsByKey } from "@/lib/goods";
import { allBoxes, anyBoxes, boxAt, cardOf, isAny, parcelOf } from "@/lib/page-data";
import { genrank, shareCard, SITE } from "@/lib/site";
import { josa, pickedText, sourceText } from "@/lib/words";

export const dynamicParams = false;
export const generateStaticParams = () => [...allBoxes(), ...anyBoxes()].map((b) => ({ slug: b.slug }));

export const generateMetadata = async ({ params }: PageProps<"/b/[slug]">): Promise<Metadata> => {
  const box = boxAt((await params).slug);
  if (!box) return {};
  const url = `/b/${encodeURIComponent(box.slug)}`;
  const card = (title: string, description: string) => ({ title, description, openGraph: shareCard(url, title, description, cardOf(box)) });
  if (box.damans.length === 0) {
    // 저마다의 말이 없어 물건 화면(/k)과 내용이 겹친다 — 검색에는 그쪽만 싣는다
    const quiet = quietOf(box);
    return {
      ...(quiet
        ? card(`${box.name}, ‘다만’ 칸이 빈 상자`, `AI ${pickedText(quiet)} 권하면서 ‘다만’은 한 번도 적지 않았습니다. 뜯기 전에 볼 것과 반품할 수 있는 마지막 날을 모았습니다.`)
        : card(`${box.name}, 뜯기 전에`, `어느 ${josa(box.name, "이든", "든")} 상자를 뜯기 전에 볼 말과, 반품할 수 있는 마지막 날입니다.`)),
      alternates: { canonical: `/k/${box.goods}` },
      robots: { index: false, follow: true },
    };
  }
  const topics = [...new Set(box.damans.map((d) => TOPICS[d.topic].label))].slice(0, 4).join(", ");
  return {
    ...card(`${box.name}, 뜯기 전에 볼 ‘다만’ ${box.damans.length}가지`, `AI가 ${josa(box.name, "을", "를")} 권하면서 붙인 말과 빼놓은 말: ${topics}. “${box.damans[0]!.lead.quote}”`),
    alternates: { canonical: url },
  };
};

const BoxPage = async ({ params }: PageProps<"/b/[slug]">) => {
  const box = boxAt((await params).slug);
  if (!box) notFound();
  const ai = quietest(box);
  const goods = goodsByKey(box.goods);
  const ld = isAny(box) || box.damans.length === 0 ? null : {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE.name, item: SITE.url },
          { "@type": "ListItem", position: 2, name: goods?.name ?? box.goods, item: `${SITE.url}/k/${box.goods}` },
          { "@type": "ListItem", position: 3, name: box.name, item: `${SITE.url}/b/${encodeURIComponent(box.slug)}` },
        ],
      },
      {
        "@type": "ItemList",
        name: `AI들이 ${box.name}에 붙인 ‘다만’`,
        numberOfItems: box.damans.length,
        itemListElement: viewFor(box, ai).stickers.map((x, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "Quotation",
            text: x.daman.lead.quote,
            creditText: `${sourceText(x.daman.lead.ai, x.daman.lead.week)}, 출처: GenRank.com`,
            dateCreated: x.daman.lead.week,
            isBasedOn: genrank.question(x.daman.lead.q),
          },
        })),
      },
    ],
  };
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
      <Parcel key={box.slug} {...parcelOf(box)} />
      <Foot wide />
    </>
  );
};
export default BoxPage;
