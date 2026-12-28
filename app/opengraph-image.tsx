import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { faceOf, loudBoxes } from "@/lib/page-data";
import { store } from "@/lib/store";

export const alt = "‘다만’이라고 크게 적힌 노란 스티커가 붙은 택배 상자";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

const Image = () => {
  const { boxes, facts } = store();
  const lead = facts.lead && boxes.get(facts.lead.slug);
  return ogImage({ name: "AI한테 묻고 산 물건이 왔나요?", line: "그 AI가 말 안 한 단점부터 떼세요", ...(lead ? faceOf(lead, facts.lead!.ai) : faceOf(loudBoxes()[0]!)) });
};
export default Image;
