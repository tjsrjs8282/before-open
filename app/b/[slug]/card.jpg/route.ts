import { notFound } from "next/navigation";
import { ogImage } from "@/lib/og";
import { boxAt, cardBoxes, faceOf } from "@/lib/page-data";

// 요청 때 그리지 않고 빌드 때 모두 그려 둔다
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => cardBoxes().map((b) => ({ slug: b.slug }));

export const GET = async (_: Request, { params }: { params: Promise<{ slug: string }> }) => {
  const box = boxAt((await params).slug);
  if (!box) notFound();
  return ogImage({ name: box.name, line: `붙은 말 ${box.damans.length}장, 뜯기 전에 보세요`, ...faceOf(box) });
};
