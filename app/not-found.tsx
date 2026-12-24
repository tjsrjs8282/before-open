import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import s from "@/components/pages.module.css";

export const metadata: Metadata = { title: "없는 주소", robots: { index: false } };

const NotFound = () => (
  <Shell>
    <h1 className={s.name}>주소가 잘못 적힌 상자입니다</h1>
    <p className={s.lede}>이 주소로는 온 상자가 없습니다. 이번 주 답에서 빠진 제품일 수도 있습니다.</p>
    <Link href="/k" className={s.go}>
      물건 목록에서 찾기
    </Link>
  </Shell>
);
export default NotFound;
