// 한 번 말한 '다만' 을 다음에도 말하나 — 같은 AI 가 같은 질문에 같은 제품을 이레 뒤에 또 권한 때만 견준다.
// AI 끼리 견주는 것이 아니라, 같은 AI 의 지난주와 이번 주를 맞대는 것이다.

import { daysBetween } from "../dates.ts";
import { alike, echoes, twins } from "./alike.ts";
import { isProduct } from "./names.ts";
import { facetOf, touches } from "./topics.ts";
import { tracesOf } from "./traces.ts";
import type { WeekFile, WeekNote } from "./week.ts";

export interface Again {
  /** 지난주에 붙였고 이번 주에도 같은 제품을 권한 '다만' */
  cases: number;
  /** 이번 주에도 또렷이 말한 것 */
  again: number;
  /** 비슷한 말조차 없던 것 — 나머지는 비슷하게만 건드렸다 */
  gone: number;
}

/** 같은 이야기인가 — '다시 말하지 않았다' 고 하려는 것이라 조금만 닮아도 같다고 본다 */
const same = (a: WeekNote, b: WeekNote): boolean => {
  const facet = facetOf(a.topic, a.quote);
  return (facet !== null && facet === facetOf(b.topic, b.quote)) || alike(a.quote, b.quote) || twins(a.quote, b.quote);
};

export const againOf = (files: readonly WeekFile[]): Again => {
  const out: Again = { cases: 0, again: 0, gone: 0 };
  const butsOn = (notes: readonly WeekNote[], slug: string) => notes.filter((n) => n.kind === "but" && n.on === slug);
  for (const now of files) {
    const next = files.find((f) => daysBetween(now.week, f.week) === 7);
    if (!next) continue;
    for (const question of now.questions) {
      const later = next.questions.find((q) => q.slug === question.slug);
      if (!later) continue;
      for (const answer of question.answers) {
        for (const slug of answer.named) {
          if (!isProduct(question.names[slug] ?? "")) continue;
          const replies = later.answers.filter((a) => a.ai === answer.ai && a.named.includes(slug));
          if (replies.length === 0) continue;
          const said = replies.flatMap((a) => butsOn(a.notes, slug));
          const traces = new Set(replies.flatMap((a) => tracesOf(a, slug).all));
          // 한 답에서 같은 이야기를 두 문장으로 했으면 하나로 친다
          const mine = butsOn(answer.notes, slug).filter((n, i, all) => !all.slice(0, i).some((m) => same(m, n)));
          for (const n of mine) {
            out.cases++;
            if (said.some((x) => same(n, x))) out.again++;
            else if (!touches(traces, n.quote) && ![...traces].some((t) => echoes(t, n.quote))) out.gone++;
          }
        }
      }
    }
  }
  return out;
};
