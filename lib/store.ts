// 화면이 읽는 자료 — 서버(빌드)에서만 부른다. data/ 에 진짜 자료가 있으면 그것을, 없으면 견본을 쓴다.
// BOX_DATA=sample 이면 진짜 자료가 있어도 견본을 쓴다(화면 시험은 늘 견본으로 돈다).

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Asked } from "./daman/asked.ts";
import type { Box } from "./daman/box.ts";
import type { Facts, Kind, Told } from "./daman/merge.ts";

export interface Store {
  boxes: Map<string, Box>;
  kinds: Map<string, Kind>;
  /** 질문 → AI 마다 권한 것 */
  asked: Map<string, Asked>;
  facts: Facts & { sample: boolean };
  /** 돌려보내는 이야기를 꺼낸 답 */
  told: Told[];
}

/** 읽어 보고 뺀 말의 수 — 진짜 자료에만 있다 */
export const droppedCount = (): number => {
  const file = path.join(process.cwd(), "data", "dropped.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as unknown[]).length : 0;
};

let kept: Store | null = null;

export const store = (): Store => {
  if (kept) return kept;
  const real = process.env.BOX_DATA !== "sample" && existsSync(path.join(process.cwd(), "data", "facts.json"));
  // 자리를 글자 그대로 적는다 — 셈해서 넘기면 빌드가 저장소 전체를 서버 묶음에 싣는다
  const read = <T>(name: "facts.json" | "boxes.json" | "kinds.json" | "asked.json" | "told.json"): T =>
    JSON.parse(readFileSync(real ? path.join(process.cwd(), "data", name) : path.join(process.cwd(), "fixtures/data", name), "utf8")) as T;
  const facts = read<Store["facts"]>("facts.json");

  // 견본이 진짜인 척 세상에 나가지 않게 — 운영 배포는 진짜 자료가 있어야만 된다
  if (facts.sample && process.env.VERCEL_ENV === "production") {
    throw new Error("견본 자료로는 운영에 올리지 않습니다. GENRANK_API_KEY 를 넣고 npm run sync, npm run data 를 돌린 뒤 data/ 를 커밋해 주세요.");
  }
  const loaded: Store = {
    boxes: new Map(read<Box[]>("boxes.json").map((b) => [b.slug, b])),
    kinds: new Map(read<Kind[]>("kinds.json").map((k) => [k.key, k])),
    asked: new Map(read<Asked[]>("asked.json").map((q) => [q.slug, q])),
    facts,
    told: read<Told[]>("told.json"),
  };
  // 개발 중에는 자료를 다시 뽑으면 바로 보이게 붙들지 않는다
  if (process.env.NODE_ENV === "production") kept = loaded;
  return loaded;
};
