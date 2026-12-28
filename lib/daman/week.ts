// 한 주의 답에서 뽑은 말만 담은 자료 — data/weeks/<주>.json.
// 답 전문은 저장소에 올리지 않는다. 짧은 인용과 어디서 왔는지만 남긴다.

import type { Day } from "../dates.ts";
import type { QuestionResults } from "../genrank/types.ts";
import { goodsOf } from "../goods.ts";
import { type AiId, aiOf } from "./ai.ts";
import { traceOf } from "./alike.ts";
import { type Back, readBack } from "./back.ts";
import { isThing } from "./names.ts";
import { ANYONE, readAnswer, SOMEONE } from "./notes.ts";
import type { NoteKind } from "./pick.ts";
import { linesOf } from "./text.ts";
import { facetsIn, type TopicId } from "./topics.ts";

/** 뽑는 규칙이 바뀌면 올린다 — 답 전문은 저장소에 없으니 다시 받아 뽑아야 한다는 뜻이다(npm run sync -- --again). 3: 돌려보내는 이야기와 말이 적힌 자리 */
export const RULES = 3;

export interface WeekNote {
  /** 제품 — 없으면 물건 모두에 대한 말 */
  on?: string;
  kind: NoteKind;
  topic: TopicId;
  quote: string;
  cut?: true;
  weight: number;
  /** 답의 어디쯤에 적혔나 — 0 이 맨 앞, 100 이 맨 끝 */
  at?: number;
}

export interface WeekAnswer {
  ai: AiId;
  /** 이 답이 권한 제품 */
  named: string[];
  notes: WeekNote[];
  /** 권한 제품 가운데 글에서 이름을 찾지 못한 것 — notes.ts 의 Read.unread */
  unread?: string[];
  /** 또렷하게 뽑지는 못했지만 나쁜 말이 건드린 이야기 — notes.ts 의 Read.near */
  near?: Record<string, string[]>;
  /** 산 물건을 돌려보내는 이야기 — back.ts. 없던 답에는 적지 않는다 */
  back?: Back[];
}

export interface WeekQuestion {
  slug: string;
  text: string;
  /** 이 질문의 답을 뽑은 규칙. RULES 보다 낮거나 없으면 옛 규칙으로 뽑은 것이다 */
  rules?: number;
  names: Record<string, string>;
  answers: WeekAnswer[];
}

export interface WeekFile {
  week: Day;
  questions: WeekQuestion[];
}

/** 답이 그 제품을 두고 건드린 이야기 — own 은 흠으로 읽힌 말만, all 은 확인하라고 이른 것까지 */
export const tracesOf = (answer: WeekAnswer, slug: string): { own: string[]; all: string[] } => {
  // 이름을 찾지 못한 제품은 그 답의 어느 말이 제 이야기인지 모른다
  const own = answer.unread?.includes(slug) ? Object.values(answer.near ?? {}).flat() : [...(answer.near?.[slug] ?? []), ...(answer.near?.[SOMEONE] ?? [])];
  // 확인하라고 이른 것도 그 이야기를 건드린 것이다 — '무게를 확인하세요' 라고 했으면 무게를 빼놓지는 않았다
  const asked = answer.notes.filter((n) => n.kind === "check" && (!n.on || n.on === slug)).flatMap((n) => [...facetsIn(n.quote), traceOf(n.quote)]);
  return { own, all: [...own, ...(answer.near?.[ANYONE] ?? []), ...asked] };
};

/** skip — 여섯 곳이 아닌 AI 의 답을 건너뛸 때 그 모델 이름을 넘긴다 */
export const readQuestion = (results: QuestionResults, skip: (model: string) => void = () => {}): WeekQuestion => {
  const names: Record<string, string> = {};
  const answers: WeekAnswer[] = [];
  const ais = new Map(results.models.map((m) => [m.model_id, aiOf(m)]));
  const goods = goodsOf(results.question.slug)?.called;
  const things = results.responses.map((r) => ({ ...r, entities: r.entities.filter((e) => isThing(e.name)) }));
  const pool = things.flatMap((r) => r.entities);

  for (const response of things) {
    const ai = ais.get(response.model_id) ?? aiOf({ model_id: response.model_id, name: "", provider: "" });
    if (!ai) {
      skip(response.model_id);
      continue;
    }
    if (response.status !== "ok" || !response.response_text) continue;
    const { named, unread, notes, near } = readAnswer(response, goods, pool);
    const back = readBack(response.response_text);
    const whole = linesOf(response.response_text).join("\n");
    const placeOf = (quote: string): { at?: number } => {
      const i = whole.indexOf(quote);
      return i < 0 ? {} : { at: Math.round((i / whole.length) * 100) };
    };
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
        ...placeOf(n.quote),
      })),
      ...(unread.length > 0 && { unread }),
      ...(Object.keys(near).length > 0 && { near }),
      ...(back.length > 0 && { back }),
    });
  }
  return { slug: results.question.slug, text: results.question.text, rules: RULES, names, answers };
};
