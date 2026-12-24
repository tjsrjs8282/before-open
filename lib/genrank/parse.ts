// 밖에서 온 답은 믿지 않고 꼴부터 본다. 모르는 꼴이면 조용히 빈 자료를 만들지 않고 어디가 다른지 말하며 멈춘다.

import { isDay } from "../dates.ts";
import type { Answer, Model, NamedEntity, QuestionResults, Run } from "./types.ts";

export class ShapeError extends Error {
  override name = "ShapeError";
}

type Bag = Record<string, unknown>;

const bag = (v: unknown, at: string): Bag => {
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new ShapeError(`${at}: 객체가 아닙니다`);
  return v as Bag;
};
const list = (v: unknown, at: string): unknown[] => {
  if (!Array.isArray(v)) throw new ShapeError(`${at}: 목록이 아닙니다`);
  return v;
};
const text = (v: unknown, at: string): string => {
  if (typeof v !== "string") throw new ShapeError(`${at}: 글이 아닙니다`);
  return v;
};
const oneOf = <T extends string>(v: unknown, all: readonly T[], at: string): T => {
  if (typeof v !== "string" || !(all as readonly string[]).includes(v)) throw new ShapeError(`${at}: 모르는 값 ${String(v)}`);
  return v as T;
};
const day = (v: unknown, at: string): string => {
  if (!isDay(v)) throw new ShapeError(`${at}: 날짜가 아닙니다`);
  return v;
};

export const parseRuns = (json: unknown): Run[] =>
  list(bag(json, "runs").runs, "runs.runs").map((r, i) => {
    const at = `runs[${i}]`;
    const b = bag(r, at);
    return {
      week_start: day(b.week_start, `${at}.week_start`),
      scope: oneOf(b.scope, ["national", "regional"] as const, `${at}.scope`),
      status: oneOf(b.status, ["running", "completed", "failed"] as const, `${at}.status`),
    };
  });

const parseModel = (v: unknown, at: string): Model => {
  const b = bag(v, at);
  return { model_id: text(b.model_id, `${at}.model_id`), name: text(b.name, `${at}.name`), provider: text(b.provider ?? "", `${at}.provider`) };
};

const parseEntity = (v: unknown, at: string): NamedEntity => {
  const b = bag(v, at);
  return { slug: text(b.slug, `${at}.slug`), name: text(b.name, `${at}.name`) };
};

const parseAnswer = (v: unknown, at: string): Answer => {
  const b = bag(v, at);
  return {
    model_id: text(b.model_id, `${at}.model_id`),
    measured_at: text(b.measured_at ?? "", `${at}.measured_at`),
    // 답이 없는 칸은 null 로 온다
    response_text: b.response_text == null ? "" : text(b.response_text, `${at}.response_text`),
    entities: b.entities == null ? [] : list(b.entities, `${at}.entities`).map((e, i) => parseEntity(e, `${at}.entities[${i}]`)),
    status: oneOf(b.status, ["ok", "empty", "failed"] as const, `${at}.status`),
  };
};

export const parseResults = (json: unknown, at = "results"): QuestionResults => {
  const b = bag(json, at);
  const q = bag(b.question, `${at}.question`);
  return {
    question: {
      slug: text(q.slug, `${at}.question.slug`),
      text: text(q.text, `${at}.question.text`),
      categories: q.categories == null ? [] : list(q.categories, `${at}.question.categories`).map((c, i) => text(c, `${at}.question.categories[${i}]`)),
    },
    week_start: day(b.week_start, `${at}.week_start`),
    models: list(b.models, `${at}.models`).map((m, i) => parseModel(m, `${at}.models[${i}]`)),
    responses: list(b.responses, `${at}.responses`).map((r, i) => parseAnswer(r, `${at}.responses[${i}]`)),
  };
};

export const parseBulk = (json: unknown): { results: QuestionResults[]; missing: string[] } => {
  const b = bag(json, "bulk");
  return {
    results: list(b.results, "bulk.results").map((r, i) => parseResults(r, `bulk.results[${i}]`)),
    missing: b.missing == null ? [] : list(b.missing, "bulk.missing").map((m, i) => text(m, `bulk.missing[${i}]`)),
  };
};
