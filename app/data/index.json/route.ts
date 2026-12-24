import { GOODS } from "@/lib/goods";
import type { IndexFile } from "@/lib/index-file";
import { allBoxes } from "@/lib/page-data";
import { store } from "@/lib/store";

export const dynamic = "force-static";

export const GET = () => {
  const { kinds, facts } = store();
  const file: IndexFile = {
    week: facts.weeks[0] ?? "",
    goods: GOODS.filter((g) => kinds.has(g.key)).map(({ key, name, group }) => ({ key, name, group })),
    boxes: allBoxes().map((b) => ({ s: b.slug, n: b.name, g: b.goods, f: b.damans.map((d) => d.first) })),
  };
  return Response.json(file);
};
