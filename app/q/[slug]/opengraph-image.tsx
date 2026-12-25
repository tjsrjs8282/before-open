import { notFound } from "next/navigation";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { faceOfAsked } from "@/lib/page-data";
import { store } from "@/lib/store";

export const alt = "AI에게 물은 질문이 적힌 송장과 ‘다만’ 스티커 한 장";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const dynamicParams = false;
export const generateStaticParams = () => [...store().asked.keys()].map((slug) => ({ slug }));

const Image = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const asked = store().asked.get((await params).slug);
  if (!asked) notFound();
  return ogImage({ name: `“${asked.text}”`, line: `AI ${asked.answers.length}곳이 권한 ${Object.keys(asked.names).length}개`, ...faceOfAsked(asked) });
};
export default Image;
