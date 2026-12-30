import type { Metadata } from "next";
import Link from "next/link";
import { Going } from "@/components/Going";
import { Q } from "@/components/Q";
import { Shell } from "@/components/Shell";
import s from "@/components/pages.module.css";
import { GOODS, GROUPS, type GroupId } from "@/lib/goods";
import { shareCard } from "@/lib/site";
import { store } from "@/lib/store";

const about = "로봇청소기 · 이어폰 · 노트북 · 의자처럼 AI한테 물어보고 사는 물건마다, AI들이 권하면서 붙인 ‘다만’을 모았습니다.";
export const metadata: Metadata = {
  title: "물건 목록",
  description: about,
  alternates: { canonical: "/k" },
  openGraph: shareCard("/k", "어떤 물건이 왔나요?", about, "/opengraph-image"),
};

const List = () => {
  const { kinds } = store();
  return (
    <Shell here="list">
      <h1 className={s.name}>어떤 물건이 왔나요?</h1>
      <p className={s.lede}>온 물건을 고르면, AI들이 그 제품을 권하면서 붙인 <Q>‘다만’이</Q> 나옵니다. 숫자는 상자가 있는 제품의 수입니다.</p>
      <div className={s.shelf}>
        {(Object.entries(GROUPS) as [GroupId, string][]).map(([id, name]) => {
          const goods = GOODS.filter((g) => g.group === id && kinds.has(g.key));
          if (goods.length === 0) return null;
          return (
            <section key={id}>
              <h2>{name}</h2>
              <ul>
                {goods.map((g) => {
                  const { boxes, quiet } = kinds.get(g.key)!;
                  return (
                    <li key={g.key}>
                      <Link href={`/k/${g.key}`}>
                        {g.name}
                        <span>
                          <Going />
                          {boxes.length + quiet.length}개
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </Shell>
  );
};
export default List;
