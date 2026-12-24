import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { store } from "@/lib/store";

const robots = (): MetadataRoute.Robots => ({
  // 견본 자료로 돌 때는 아무것도 싣지 않는다
  rules: store().facts.sample ? { userAgent: "*", disallow: "/" } : { userAgent: "*", allow: "/" },
  sitemap: `${SITE.url}/sitemap.xml`,
});
export default robots;
