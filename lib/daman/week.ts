// 한 주의 답에서 뽑은 말만 담은 자료 — data/weeks/<주>.json.
// 답 전문은 저장소에 올리지 않는다. 짧은 인용과 어디서 왔는지만 남긴다.

import type { Day } from "../dates.ts";
import type { QuestionResults } from "../genrank/types.ts";
import { goodsOf } from "../goods.ts";
import { type AiId, aiOf } from "./ai.ts";
import { readAnswer } from "./notes.ts";
import type { NoteKind } from "./pick.ts";
import type { TopicId } from "./topics.ts";

/** 뽑는 규칙이 바뀌면 올린다 — 저장해 둔 답에서 다시 뽑아야 한다는 뜻이다 */
export const RULES = 1;

export interface WeekNote {
  /** 제품 — 없으면 물건 모두에 대한 말 */
  on?: string;
  kind: NoteKind;
  topic: TopicId;
  quote: string;
  cut?: true;
  weight: number;
}

export interface WeekAnswer {
  ai: AiId;
  /** 이 답이 권한 제품 */
  named: string[];
  notes: WeekNote[];
}

export interface WeekQuestion {
  slug: string;
  text: string;
  names: Record<string, string>;
  answers: WeekAnswer[];
}

export interface WeekFile {
  week: Day;
  rules: number;
  questions: WeekQuestion[];
}

export const readQuestion = (results: QuestionResults, warn: (line: string) => void = () => {}): WeekQuestion => {
  const names: Record<string, string> = {};
  const answers: WeekAnswer[] = [];
  const ais = new Map(results.models.map((m) => [m.model_id, aiOf(m)]));
  const goods = goodsOf(results.question.slug)?.name;

  for (const response of results.responses) {
    const ai = ais.get(response.model_id) ?? aiOf({ model_id: response.model_id, name: "", provider: "" });
    if (!ai) {
      warn(`모르는 AI 라 건너뜁니다: ${response.model_id} (${results.question.slug})`);
      continue;
    }
    if (response.status !== "ok" || !response.response_text) continue;
    const { named, notes } = readAnswer(response, goods);
    for (const e of response.entities) names[e.slug] ??= e.name;
    answers.push({
      ai,
      named,
      notes: notes.map((n) => ({
        ...(n.entity ? { on: n.entity } : {}),
        kind: n.kind,
        topic: n.topic,
        quote: n.quote,
        ...(n.cut ? { cut: true as const } : {}),
        weight: n.weight,
      })),
    });
  }
  return { slug: results.question.slug, text: results.question.text, names, answers };
};
