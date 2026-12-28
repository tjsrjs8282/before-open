// 산 물건을 돌려보내는 이야기가 답에 있었나 — 반품 · 환불 · 교환, 써 보는 기간, 포장을 뜯는 이야기.
// '알려 주지 않았다' 고 말하려고 세는 것이라 넓게 건진다. 며칠 안인지까지 적었는지는 건진 문장에서 따로 가린다.

import { linesOf, sentencesOf } from "./text.ts";

/** back 반품 · 환불 · 교환 — trial 써 보고 돌려보내는 기간 — open 포장을 뜯거나 버리는 이야기 */
export type BackKind = "back" | "trial" | "open";

export interface Back {
  about: BackKind;
  /** 그 문장. 길면 그 말의 앞뒤만 남기고 … 를 붙인다 */
  quote: string;
}

/** 부품을 갈아 끼우는 '교환' 은 돌려보내는 이야기가 아니다 */
const PART = "축|키캡|스위치|렌즈|필터|배터리|이어팁|이어패드|부품|헤드|칼날|날|브러시|솔|패드|걸레|먼지봉투|소모품|잉크|토너|카트리지|커버|스트랩|밴드|줄|케이블|공기|데이터|정보|열";
const KINDS: readonly (readonly [BackKind, RegExp])[] = [
  ["back", new RegExp(`반품|환불|청약\\s*철회|돌려\\s?(?:보내|보낼|줄\\s*수|받)|(?<!(?:${PART})(?:를|을|의)?\\s?)교환\\s*(?:조건|정책|기간|규정|비용|신청|요청|가능\\s*(?:기간|여부))|(?:무료|단순|불량|변심)\\s*(?:시\\s*)?교환`)],
  ["trial", /체험\s*(?:기간|판매|후)|(?:\d+\s*(?:일|박)|무료|수면)\s*(?:간\s*)?(?:무료\s*)?체험|시험\s*사용/],
  ["open", /개봉|포장(?:을|재를|재)?\s*(?:뜯|훼손|풀|버리|보관)|(?:상자|박스)(?:를)?\s*(?:뜯|버리|보관)|뜯(?:으면|어도|어\s*보|기\s*전|은\s*(?:뒤|후))/],
];

const MAX = 150;
/** 넘치는 문장은 그 말의 앞뒤만 — 글자는 고치지 않는다 */
const clip = (line: string, at: number): string => {
  if (line.length <= MAX) return line;
  const from = at < 60 ? 0 : line.indexOf(" ", at - 60) + 1;
  const end = from + MAX - 4 >= line.length ? line.length : line.lastIndexOf(" ", from + MAX - 4);
  return `${from > 0 ? "… " : ""}${line.slice(from, end)}${end < line.length ? " …" : ""}`;
};

export const readBack = (raw: string): Back[] => {
  const out: Back[] = [];
  for (const line of linesOf(raw).flatMap(sentencesOf)) {
    const hit = KINDS.map(([about, shape]) => ({ about, at: line.search(shape) })).find((x) => x.at >= 0);
    if (!hit) continue;
    const quote = clip(line, hit.at);
    if (!out.some((b) => b.quote === quote)) out.push({ about: hit.about, quote });
  }
  return out;
};

/** 며칠 안에 돌려보낼 수 있는지까지 적었나 — '반품 기간을 확인하세요' 는 아니다 */
export const tellsDays = (b: Back): boolean => b.about !== "open" && /\d+\s*(?:일|주(?!년)|개월|달|박)|일주일|보름|(?:한|두|세)\s*달/.test(b.quote);

/** 법이 정한 7일을 적었나 */
export const tellsSeven = (b: Back): boolean => b.about === "back" && /(?<!\d)7\s*일|일주일|(?<!\d)1\s*주(?:일)?(?!년)/.test(b.quote);

/** 포장을 뜯은 뒤에도 돌려보낼 수 있는지를 적었나 */
export const tellsOpening = (b: Back): boolean => KINDS[2]![1].test(b.quote) && KINDS[0]![1].test(b.quote);
