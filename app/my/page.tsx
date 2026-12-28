import type { Metadata } from "next";
import { MyBoxes } from "@/components/MyBoxes";
import { Shell } from "@/components/Shell";
import s from "@/components/pages.module.css";
import { BIG } from "@/lib/big";

export const metadata: Metadata = {
  title: "내 상자",
  description: "뜯은 상자마다 반품할 수 있는 날과, 그 뒤에 새로 붙은 ‘다만’을 봅니다.",
  alternates: { canonical: "/my" },
  robots: { index: false, follow: true },
};

const My = () => (
  <Shell here="my">
    <h1 className={s.name}>{BIG.mine}</h1>
    <MyBoxes />
  </Shell>
);
export default My;
