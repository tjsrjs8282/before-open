import type { MetadataRoute } from "next";
import { loudBoxes } from "@/lib/page-data";
import { SITE } from "@/lib/site";
import { lastWeek } from "@/lib/daman/box";
import { store } from "@/lib/store";

const sitemap = (): MetadataRoute.Sitemap => {
  const { kinds, facts } = store();
  const week = facts.weeks[0];
  const at = (path: string, day = week) => ({ url: `${SITE.url}${path}`, ...(day ? { lastModified: day } : {}) });
  return [at("/"), at("/k"), at("/how"), ...[...kinds.keys()].map((k) => at(`/k/${k}`)), ...loudBoxes().map((b) => at(`/b/${encodeURIComponent(b.slug)}`, lastWeek(b)))];
};
export default sitemap;
