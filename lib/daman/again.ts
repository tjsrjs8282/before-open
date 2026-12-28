// 한 번 말한 '다만' 을 다음에도 말하나 — 같은 AI 가 같은 질문에 같은 제품을 이레 뒤에 또 권한 때만 견준다.
// AI 끼리 견주는 것이 아니라, 같은 AI 의 지난주와 이번 주를 맞대는 것이다.

import { type Day, daysBetween } from "../dates.ts";
import type { AiId } from "./ai.ts";
import { alike, echoes, MARK, stems, traceOf, twins } from "./alike.ts";
import { isProduct } from "./names.ts";
import { facetOf, facetsIn, touches } from "./topics.ts";
import { tracesOf } from "./traces.ts";
import type { WeekAnswer, WeekFile, WeekNote } from "./week.ts";

export interface Again {
  /** 지난주에 붙였고 이번 주에도 같은 제품을 권한 '다만' */
  cases: number;
  /** 이번 주에도 또렷이 말한 것 */
  again: number;
  /** 비슷한 말조차 없던 것 — 나머지는 비슷하게만 건드렸다 */
  gone: number;
}

interface Case {
  now: "again" | "near" | "gone";
  ai: AiId;
  slug: string;
  name: string;
  q: string;
  note: WeekNote;
  week: Day;
  /** 이레 뒤 */
  next: Day;
}

/** 지난주에 하고 이번 주에는 하지 않은 말의 보기 */
export interface Forgot {
  ai: AiId;
  slug: string;
  name: string;
  q: string;
  quote: string;
  week: Day;
  next: Day;
}

/** 같은 이야기인가 — 한 답 안에서 두 번 한 말을 하나로 칠 때 */
const same = (a: WeekNote, b: WeekNote): boolean => {
  const facet = facetOf(a.topic, a.quote);
  return (facet !== null && facet === facetOf(b.topic, b.quote)) || alike(a.quote, b.quote) || twins(a.quote, b.quote);
};

/** 갈래를 가르는 낱말로 고쳐 읽는다 — '크고 비쌀 수 있어요' 는 크기와 값 이야기고, '앞 조명' 은 '전면 조명' 이다 */
const plain = (text: string): string => text.replace(/비쌀|비쌌|비쌈/g, "비싸").replace(/크고|커서|크며/g, "크기").replace(/(?:앞면?|전면)\s*조명/g, "전면 조명");

/** 다시 말했나 — 한 문장에 여러 이야기가 섞였으면 하나만 겹쳐도 다시 말한 것으로 친다 */
const repeats = (a: WeekNote, b: WeekNote): boolean => {
  const [x, y] = [plain(a.quote), plain(b.quote)];
  const facets = facetsIn(x).filter((f) => !f.endsWith("-?"));
  return same(a, b) || facetsIn(y).some((f) => facets.includes(f)) || echoes(traceOf(y), x);
};

/** 이번 주 답이 그 제품을 두고 한 말 어디에도 없나 — '사라졌다' 고 하려는 것이라, 낱말 하나만 겹쳐도 사라졌다고 하지 않는다 */
const vanished = (answers: readonly WeekAnswer[], slug: string, quote: string): boolean => {
  const voices = answers.flatMap((a) => a.notes.filter((n) => !n.on || n.on === slug)).map((n) => plain(n.quote));
  const traces = answers.flatMap((a) => tracesOf(a, slug).all);
  const heard = new Set([...traces, ...voices.flatMap(facetsIn)]);
  const words = new Set([...stems(voices.join(" ")), ...traces.filter((t) => t.startsWith(MARK)).flatMap((t) => t.slice(MARK.length).split(" "))]);
  const mine = plain(quote);
  return !touches(heard, mine) && ![...traces, ...voices.map(traceOf)].some((t) => echoes(t, mine)) && ![...stems(mine)].some((w) => words.has(w));
};

export const casesOf = (files: readonly WeekFile[]): Case[] => {
  const out: Case[] = [];
  const butsOn = (notes: readonly WeekNote[], slug: string) => notes.filter((n) => n.kind === "but" && n.on === slug);
  for (const now of files) {
    const next = files.find((f) => daysBetween(now.week, f.week) === 7);
    if (!next) continue;
    for (const question of now.questions) {
      const later = next.questions.find((q) => q.slug === question.slug);
      if (!later) continue;
      for (const answer of question.answers) {
        for (const slug of answer.named) {
          const name = question.names[slug] ?? "";
          if (!isProduct(name)) continue;
          const replies = later.answers.filter((a) => a.ai === answer.ai && a.named.includes(slug));
          if (replies.length === 0) continue;
          const said = replies.flatMap((a) => butsOn(a.notes, slug));
          // 한 답에서 같은 이야기를 두 문장으로 했으면 하나로 친다
          const mine = butsOn(answer.notes, slug).filter((n, i, all) => !all.slice(0, i).some((m) => same(m, n)));
          for (const note of mine) {
            const state = said.some((x) => repeats(note, x)) ? "again" : vanished(replies, slug, note.quote) ? "gone" : "near";
            out.push({ now: state, ai: answer.ai, slug, name, q: question.slug, note, week: now.week, next: next.week });
          }
        }
      }
    }
  }
  return out;
};

export const againOf = (files: readonly WeekFile[]): Again => {
  const all = casesOf(files);
  const count = (now: Case["now"]) => all.filter((c) => c.now === now).length;
  return { cases: all.length, again: count("again"), gone: count("gone") };
};

/** 비슷한 말조차 사라진 것의 보기 — 새것부터, 물건도 AI 도 겹치지 않게. 값은 바뀌는 것이라 고르지 않는다 */
export const forgotOf = (files: readonly WeekFile[], max: number): Forgot[] => {
  const out: Forgot[] = [];
  const clear = casesOf(files)
    .filter((c) => c.now === "gone" && c.note.topic !== "price" && !c.note.cut && c.note.quote.length >= 16 && c.note.quote.length <= 70)
    .sort((a, b) => b.next.localeCompare(a.next) || b.note.weight - a.note.weight || a.name.localeCompare(b.name, "ko"));
  for (const { ai, slug, name, q, note, week, next } of clear) {
    if (out.length < max && !out.some((x) => x.ai === ai || x.q === q)) out.push({ ai, slug, name, q, quote: note.quote, week, next });
  }
  return out;
};
