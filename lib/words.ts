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

/** 스티커 위 띠 — 물어본 AI 가 이 말을 했는지 */
export const bandText = (seen: Seen, ai: AiId | null, picked: number): string => {
  if (!ai || picked === 0) {
    const who = names(seen.daman);
    return who.length === 1 ? `${who[0]}만 한 말` : `${who.length}곳이 한 말`;
  }
  const me = `${AI[ai].name}${AI[ai].subject}`;
  if (seen.heard === "never") return picked === 1 ? `${me} 권하면서 안 한 말` : `${me} ${picked}번 권하면서 안 한 말`;
  if (seen.heard === "sometimes") return `${me} ${picked}번 권하면서 ${seen.said}번만 한 말`;
  return `${AI[ai].name}도 한 말`;
};

/** 누가 몇 번 권했나 — '3곳이 12번' · 'ChatGPT가 4번' */
export const pickedText = ({ ais, times }: Quiet): string => `${ais.length === 1 ? `${AI[ais[0]!].name}${AI[ais[0]!].subject}` : `${ais.length}곳이`} ${times}번`;

const TIMES = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"] as const;
/** 열 번에 몇 번꼴인가 — 말로 */
export const inTen = (n: number): string => (n <= 0 ? "열 번에 한 번도 안 되는 꼴" : n >= 10 ? "거의 매번" : `열 번에 ${TIMES[n]} 번꼴`);

export const sourceText = (ai: AiId, week: Day): string => `${AI[ai].name}, ${monthDay(week)} 답`;

/** 판매자에게 보낼 글 — 법이 정한 말만 적고 까닭을 지어내지 않는다 */
export const returnLetter = (product: string, received: Day | null): string =>
  [
    `${received ? `${monthDay(received)}에 받은 ` : ""}${product} 반품을 신청합니다.`,
    "받은 날부터 7일 안에 청약을 철회할 수 있다는 전자상거래법 제17조에 따른 것입니다.",
    "제품을 확인하려고 포장을 뜯었고, 사용하지는 않았습니다.",
    "물건을 언제 가지러 오시는지와 환불 날짜를 알려 주세요.",
  ].join("\n");
