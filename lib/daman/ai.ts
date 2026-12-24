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

export const isAiId = (v: unknown): v is AiId => typeof v === "string" && (AI_IDS as readonly string[]).includes(v);

// 차례가 뜻이 있다 — 구글 AI 개요와 Gemini 는 만든 곳이 같아 좁은 것부터 본다
const RULES: [AiId, RegExp][] = [
  ["google-overview", /overview|\baio\b|ai\s*개요/i],
  ["naver-tab", /ai[\s_-]*(tab|탭)/i],
  ["naver-briefing", /brief|브리핑|naver/i],
  ["gemini", /gemini/i],
  ["claude", /claude|anthropic/i],
  ["chatgpt", /gpt|openai/i],
];

export const aiOf = (model: Model): AiId | null => {
  const all = `${model.model_id} ${model.name} ${model.provider}`;
  return RULES.find(([, pattern]) => pattern.test(all))?.[0] ?? null;
};
