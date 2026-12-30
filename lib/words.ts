// 화면에 찍는 문장 — 숫자와 이름이 들어가는 것만. 말한 쪽이 AI 라는 것과 언제의 말인지를 늘 같이 적는다.

import { AI, type AiId } from "./daman/ai.ts";
import type { Daman, Quiet, Seen } from "./daman/box.ts";
import { type Day, monthDay } from "./dates.ts";

/** 받침이 있으면 앞엣것, 없으면 뒤엣것 — 숫자와 영문은 소리로 정한다 */
export const josa = (word: string, withBatchim: string, without: string): string => {
  const last = word.replace(/[^0-9a-z가-힣]+$/i, "").at(-1) ?? "";
  if (/[가-힣]/.test(last)) return word + ((last.charCodeAt(0) - 0xac00) % 28 > 0 ? withBatchim : without);
  if (/\d/.test(last)) return word + (/[013678]/.test(last) ? withBatchim : without);
  return word + (/[lmnr]/i.test(last) ? withBatchim : without);
};

const names = (d: Daman): string[] => (Object.keys(d.said) as AiId[]).map((ai) => AI[ai].name);

/** 그 AI 도 한 말 — 또렷하게 뽑지 못한 답만 있으면 '비슷하게' 라고 적는다 */
export const alsoText = (seen: Seen, ai: AiId): string => `${AI[ai].name}도 ${seen.said > 0 ? "" : "비슷하게 "}한 말`;

/** 스티커 위 띠 — 물어본 AI 가 이 말을 했는지 */
export const bandText = (seen: Seen, ai: AiId | null, picked: number): string => {
  if (!ai || picked === 0) {
    const who = names(seen.daman);
    return who.length === 1 ? `${who[0]}만 한 말` : `${who.length}곳이 한 말`;
  }
  const me = `${AI[ai].name}${AI[ai].subject}`;
  if (seen.heard === "never") return picked === 1 ? `${me} 권하면서 안 한 말` : `${me} ${picked}번 권하면서 안 한 말`;
  if (seen.heard === "sometimes") return `${me} ${picked}번 권하면서 ${seen.missed}번은 안 한 말`;
  return alsoText(seen, ai);
};

/** 누가 몇 번 권했나 — '3곳이 12번' · 'ChatGPT가 4번' */
export const pickedText = ({ ais, times }: Quiet): string => `${ais.length === 1 ? `${AI[ais[0]!].name}${AI[ais[0]!].subject}` : `${ais.length}곳이`} ${times}번`;

/** 정말 한마디도 없었나 — 아니면 또렷한 말을 찾지 못한 것뿐이다 */
export const isBlank = (q: Quiet): boolean => q.silent >= q.times;

/** '다만'이 없는 상자에 적는 말 */
export const quietText = (q: Quiet): string =>
  isBlank(q) ? `${pickedText(q)} 권하면서 ‘다만’을 한 번도 적지 않았습니다.` : `${pickedText(q)} 권했는데, 또렷한 ‘다만’은 찾지 못했습니다.${q.silent > 0 ? ` 그 가운데 적어도 ${q.silent}번은 한마디도 없었습니다.` : ""}`;

const TIMES = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"] as const;
/** 열 번에 몇 번꼴인가 — 말로 */
export const inTen = (n: number): string => (n <= 0 ? "열 번에 한 번도 안 되는 꼴" : n >= 10 ? "거의 매번" : `열 번에 ${TIMES[n]} 번꼴`);

export const sourceText = (ai: AiId, week: Day): string => `${AI[ai].name}, ${monthDay(week)} 답`;

/** 스티커 아랫줄 — 띠에 적힌 '안 한 말'을 누가 언제 했는지 */
export const saidText = (ai: AiId, week: Day): string => `${AI[ai].name}${AI[ai].subject} ${monthDay(week)}에 한 말`;

/** 그 옆의 링크. GenRank.com 의 질문 화면에는 가장 새로 잰 답만 있다. 그 전에 한 말에 '원문' 이라고 적으면 눌러도 그 말이 없다 */
export const outText = (said: Day, last: Day): { text: string; label: string } =>
  said === last
    ? { text: "원문", label: "GenRank.com의 그 질문에서 원문 보기" }
    : { text: "그 질문", label: `GenRank.com의 그 질문 보기. ${monthDay(last)}에 잰 답이 있습니다` };

/** 인용이 여럿 있는 화면에 한 번 적는다 — 모두 가장 새로 잰 답이면 적을 것이 없다 */
export const pastText = (said: readonly Day[], last: Day): string =>
  said.some((week) => week !== last) ? `GenRank.com에는 ${monthDay(last)}에 잰 답만 펴져 있어, 그 전에 한 말은 보이지 않을 수 있습니다.` : "";

/** 받은 답이 없는 사람이 눌러 보는 보기 글. AI 의 답이 아니라 손으로 쓴 것이고, 제품을 두고 지어낸 말은 넣지 않는다 */
export const sampleAnswer = (product: string): string => `[보기 글입니다. AI가 쓴 답이 아닙니다]\n\n${josa(product, "을", "를")} 추천합니다.\n가격은 파는 곳마다 다르니 사기 전에 확인하세요.`;

/** 판매자에게 보낼 글 — 법이 정한 말만 적고 까닭을 지어내지 않는다 */
export const returnLetter = (product: string, received: Day | null): string =>
  [
    `${received ? `${monthDay(received)}에 받은 ` : ""}${product} 반품을 신청합니다.`,
    "받은 날부터 7일 안에 청약을 철회할 수 있다는 전자상거래법 제17조에 따른 것입니다.",
    "제품을 확인하려고 포장을 뜯었고, 사용하지는 않았습니다.",
    "물건을 언제 가지러 오시는지와 환불 날짜를 알려 주세요.",
  ].join("\n");
