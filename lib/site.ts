// 사이트 이름과 주소. 주소는 배포할 때 정해진다 — 정해 두지 않으면 Vercel 이 알려 주는 운영 주소를 쓴다.

const host = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3060");

export const SITE = {
  name: "뜯기 전에",
  url: host.replace(/\/$/, ""),
  line: "AI한테 묻고 산 물건이 왔다면, 그 AI가 말 안 한 단점부터 떼어 보세요.",
  about: "ChatGPT · Claude · Gemini · 네이버 · 구글의 AI한테 묻고 산 물건이 도착한 날 씁니다. 그 AI가 말 안 한 단점은 ‘다만’ 스티커로 상자에 붙어 있고, 뜯어도 되는 까닭과 돌려보낼 수 있는 마지막 날은 상자 안에 들어 있습니다.",
} as const;

/** 코드와 자료가 있는 곳 */
export const REPO = "https://github.com/tjsrjs8282/before-open";

const GENRANK = "https://www.genrank.com/ko-kr";
export const genrank = {
  home: GENRANK,
  question: (slug: string) => `${GENRANK}/q/${encodeURIComponent(slug)}`,
  /** 그 질문에 AI 마다 답한 글이 있는 자리. 질문 화면의 맨 위는 순위표라 답까지 한참 내려가야 한다 */
  answers: (slug: string) => `${GENRANK}/q/${encodeURIComponent(slug)}#model-answers`,
  entity: (slug: string) => `${GENRANK}/e/${encodeURIComponent(slug)}`,
};

/** 공유 카드에 적을 것 한 벌. 화면마다 일부만 적으면 바깥 틀에서 정한 것(사이트 이름 · 그림)이 통째로 사라져, 늘 다 적는다.
 *  그림은 그 주소의 opengraph-image 가 있으면 그것이 쓰이고, 없는 화면만 image 를 넘긴다 */
const CARD_ALT = "‘다만’이라고 크게 적힌 스티커와 송장이 붙은 택배 상자";
export const shareCard = (url: string, title: string, description: string, image?: string) => ({
  type: "website" as const,
  locale: "ko_KR",
  siteName: SITE.name,
  url,
  title,
  description,
  ...(image ? { images: [{ url: image, width: 1200, height: 630, type: "image/jpeg", alt: CARD_ALT }] } : {}),
});
