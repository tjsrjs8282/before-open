// GenRank.com API v2 의 답 가운데 이 서비스가 쓰는 칸만 적는다.
// 전체 꼴: https://www.genrank.com/api/v2/docs.md

import type { Day } from "../dates.ts";

export interface Run {
  week_start: Day;
  scope: "national" | "regional";
  status: "running" | "completed" | "failed";
}

export interface Model {
  model_id: string;
  name: string;
  provider: string;
}

export interface NamedEntity {
  slug: string;
  name: string;
}

export interface Answer {
  model_id: string;
  measured_at: string;
  response_text: string;
  /** 이 답에 나온 이름 */
  entities: NamedEntity[];
  status: "ok" | "empty" | "failed";
}

export interface QuestionResults {
  question: { slug: string; text: string; categories: string[] };
  week_start: Day;
  models: Model[];
  responses: Answer[];
}
