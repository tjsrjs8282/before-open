import { notFound } from "next/navigation";
import { goodsByKey } from "@/lib/goods";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { faceOfKind } from "@/lib/page-data";
import { store } from "@/lib/store";

export const alt = "물건 이름이 적힌 송장과 ‘다만’ 스티커 한 장";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const dynamicParams = false;
export const generateStaticParams = () => [...store().kinds.keys()].map((key) => ({ key }));

const Image = async ({ params }: { params: Promise<{ key: string }> }) => {
  const { key } = await params;
  const kind = store().kinds.get(key);
  if (!kind) notFound();
  const n = kind.boxes.length;
  return ogImage({ name: goodsByKey(key)?.name ?? key, line: n > 0 ? `‘다만’이 붙은 제품 ${n}개` : "뜯기 전에 볼 말", ...faceOfKind(kind) });
};
export default Image;
