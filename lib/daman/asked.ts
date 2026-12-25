// 질문 하나에 AI 마다 무엇을 권했나 — /q/[질문] 화면의 자료(data/asked.json).
// 질문마다 가장 새로 잰 주의 답만 남긴다. 이름과 차례만 있고 답의 글은 없다.

import type { Day } from "../dates.ts";
import { GOODS } from "../goods.ts";
import { josa } from "../words.ts";
import { AI_IDS, type AiId } from "./ai.ts";
import { isProduct } from "./names.ts";
import type { WeekFile, WeekQuestion } from "./week.ts";

export interface Asked {
  slug: string;
  text: string;
  /** 물건 갈래 */
  goods: string;
  week: Day;
  names: Record<string, string>;
  /** 권한 제품 — 답에 나온 차례대로 */
  answers: { ai: AiId; named: string[] }[];
}

const answersOf = (q: WeekQuestion): Asked["answers"] =>
  AI_IDS.flatMap((ai) => {
    const named = [...new Set(q.answers.filter((a) => a.ai === ai).flatMap((a) => a.named))].filter((slug) => isProduct(q.names[slug] ?? ""));
    return named.length > 0 ? [{ ai, named }] : [];
  });

export const askedOf = (files: readonly WeekFile[]): Asked[] => {
  const weeks = [...files].sort((a, b) => (a.week < b.week ? 1 : -1));
  return GOODS.flatMap((goods) =>
    goods.questions.flatMap((slug) => {
      for (const { week, questions } of weeks) {
        const q = questions.find((x) => x.slug === slug);
        const answers = q ? answersOf(q) : [];
        if (!q || answers.length === 0) continue;
        const used = [...new Set(answers.flatMap((a) => a.named))];
        return [{ slug, text: q.text, goods: goods.key, week, names: Object.fromEntries(used.map((s) => [s, q.names[s]!])), answers }];
      }
      return [];
    }),
  );
};

/** 검색 결과와 공유 카드에 나오는 설명 — 권한 제품 이름을 적어 질문마다 다르게 */
export const lineOf = (asked: Asked, goods: string): string => {
  const names = Object.values(asked.names);
  const some = names.slice(0, 2).join(", ") + (names.length > 2 ? " 등" : "");
  return `이렇게 묻고 산 ${josa(goods, "이", "가")} 왔다면, AI들이 권한 ${some} ${names.length}개 가운데 온 것을 고르세요. 물어본 AI가 빼놓은 ‘다만’과 반품할 수 있는 마지막 날이 나옵니다.`;
};
