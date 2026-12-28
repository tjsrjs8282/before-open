import type { Shelf } from "@/lib/index-file";
import { loudBoxes } from "@/lib/page-data";
import { store } from "@/lib/store";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => [...store().kinds.keys()].map((goods) => ({ goods }));

/** 물건 하나의 상자마다 붙은 말 — 받은 답을 붙여 넣은 사람에게 빠진 말이 몇 장인지 세어 줄 때 쓴다 */
export const GET = async (_: Request, { params }: { params: Promise<{ goods: string }> }) => {
  const { goods } = await params;
  const shelf: Shelf = loudBoxes()
    .filter((b) => b.goods === goods)
    .map(({ slug, damans }) => ({ slug, damans }));
  return Response.json(shelf);
};
