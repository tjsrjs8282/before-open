import type { Metadata } from "next";
import { Found } from "@/components/Found";
import { Fresh } from "@/components/Fresh";
import { Parcel } from "@/components/Parcel";
import { Foot } from "@/components/Shell";
import { loudBoxes, parcelOf } from "@/lib/page-data";
import { shareCard, SITE } from "@/lib/site";
import { store } from "@/lib/store";

export const metadata: Metadata = { alternates: { canonical: "/" }, openGraph: shareCard("/", SITE.line, SITE.about) };

const Home = () => {
  const { boxes, facts } = store();
  const box = (facts.lead && boxes.get(facts.lead.slug)) ?? loudBoxes()[0];
  if (!box) throw new Error("보여 줄 상자가 없습니다. npm run data 를 먼저 돌려 주세요.");
  const ld = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: SITE.url,
    description: SITE.about,
    inLanguage: "ko",
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <Parcel {...parcelOf(box, facts.lead?.slug === box.slug ? facts.lead.ai : undefined)} home />
      <Fresh />
      <Found />
      <Foot wide />
    </>
  );
};
export default Home;
