// GenRank.com 이 한국어로 묻는 AI 서비스 여섯. 모델 이름은 주마다 바뀌므로 이름 안의 말로 알아본다.

import type { Model } from "../genrank/types.ts";

export const AI_IDS = ["chatgpt", "naver-briefing", "claude", "gemini", "google-overview", "naver-tab"] as const;
export type AiId = (typeof AI_IDS)[number];

/** 이름은 글자로만 적는다 — 로고를 쓰지 않는다. josa: 은 · 는 */
export const AI: Record<AiId, { name: string; josa: "은" | "는"; subject: "이" | "가" }> = {
  chatgpt: { name: "ChatGPT", josa: "는", subject: "가" },
  "naver-briefing": { name: "네이버 AI 브리핑", josa: "은", subject: "이" },
  claude: { name: "Claude", josa: "는", subject: "가" },
  gemini: { name: "Gemini", josa: "는", subject: "가" },
  "google-overview": { name: "구글 AI 개요", josa: "는", subject: "가" },
  "naver-tab": { name: "네이버 AI탭", josa: "은", subject: "이" },
};

/** 말을 걸지 않아도 검색 결과 맨 위에 뜨는 답. 나머지 넷은 사람이 물어봐야 답한다 */
export const ON_SEARCH: readonly AiId[] = ["naver-briefing", "google-overview"];

export const isAiId = (v: unknown): v is AiId => typeof v === "string" && (AI_IDS as readonly string[]).includes(v);

/**
 * 회사부터 보고 그 안에서 가른다 — 네이버도 구글도 제 답을 'overview' 라고 부른다.
 * 여섯 곳이 아니면 null: 2026년 11월까지는 구글 AI 모드와 코파일럿도 쟀다.
 */
export const aiOf = (model: Model): AiId | null => {
  const all = `${model.model_id} ${model.name} ${model.provider}`.toLowerCase();
  if (/naver|네이버/.test(all)) return /overview|brief|브리핑/.test(all) ? "naver-briefing" : /mode|\btab\b|탭/.test(all) ? "naver-tab" : null;
  if (/copilot|bing/.test(all)) return null;
  if (/claude|anthropic/.test(all)) return "claude";
  if (/gemini/.test(all)) return "gemini";
  if (/google|구글/.test(all)) return /overview|개요/.test(all) ? "google-overview" : null;
  return /gpt|openai/.test(all) ? "chatgpt" : null;
};
