// 받아 둔 답(.cache)에서 말을 뽑아 data/weeks/<주>.json 을 쓰고, 모두 합쳐 화면이 읽는 자료를 만든다.
//   npm run data            진짜 자료 → data/
//   npm run sample          견본 자료 → fixtures/data/  (실제 AI 답이 아니다)

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { SAMPLE_WEEKS, sampleResults } from "../fixtures/sample.ts";
import { askedOf } from "../lib/daman/asked.ts";
import { merge } from "../lib/daman/merge.ts";
import { readQuestion, type WeekFile } from "../lib/daman/week.ts";
import { parseResults } from "../lib/genrank/parse.ts";
import { QUESTIONS } from "../lib/goods.ts";

const sample = process.argv.includes("--sample");
const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, sample ? "fixtures/data" : "data");
const CACHE = path.join(ROOT, ".cache/genrank");

const names = async (dir: string): Promise<string[]> => readdir(dir).catch(() => []);
const json = async (file: string): Promise<unknown> => JSON.parse(await readFile(file, "utf8"));
const save = async (file: string, value: unknown) => {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(value, null, 1)}\n`, "utf8");
};

/** 규칙이 뽑았지만 읽어 보니 맞지 않아 뺀 말 — 다른 제품 이야기이거나 흠이 아니었다. 까닭을 같이 적어 둔다 */
interface Dropped {
  week: string;
  q: string;
  ai: string;
  quote: string;
  why: string;
}
const idOf = (d: Omit<Dropped, "why">): string => [d.week, d.q, d.ai, d.quote].join("\n");
const dropped = new Set(sample ? [] : ((await json(path.join(OUT, "dropped.json")).catch(() => [])) as Dropped[]).map(idOf));

const order = (slug: string) => QUESTIONS.indexOf(slug);

/** 다루지 않는 AI — 이름마다 한 번만 알린다 */
const skipped = new Set<string>();

/** 받아 둔 답이 있는 주는 새 규칙으로 다시 뽑고, 저장소에만 있는 질문은 그대로 둔다 */
const weekFromCache = async (week: string, known: WeekFile | null): Promise<WeekFile> => {
  const questions = new Map((known?.questions ?? []).map((q) => [q.slug, q]));
  const dir = path.join(CACHE, week);
  for (const file of await names(dir)) {
    if (!file.endsWith(".json")) continue;
    const raw = await json(path.join(dir, file));
    if (raw === null) continue; // 그 주에 재지 않은 질문
    const q = readQuestion(parseResults(raw, `${week}/${file}`), (model) => skipped.add(model));
    for (const a of q.answers) a.notes = a.notes.filter((n) => !dropped.has(idOf({ week, q: q.slug, ai: a.ai, quote: n.quote })));
    questions.set(q.slug, q);
  }
  return { week, questions: [...questions.values()].sort((a, b) => order(a.slug) - order(b.slug)) };
};

const files: WeekFile[] = [];
if (sample) {
  for (const [i, week] of SAMPLE_WEEKS.entries()) files.push({ week, questions: sampleResults(i).map((r) => readQuestion(r)) });
} else {
  const kept = new Map<string, WeekFile>();
  for (const file of await names(path.join(OUT, "weeks"))) {
    if (file.endsWith(".json")) kept.set(file.slice(0, -5), (await json(path.join(OUT, "weeks", file))) as WeekFile);
  }
  for (const week of new Set([...kept.keys(), ...(await names(CACHE))])) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(week)) files.push(await weekFromCache(week, kept.get(week) ?? null));
  }
}

const full = files.filter((f) => f.questions.length > 0);
if (full.length === 0) {
  console.error("받아 둔 답이 없습니다. 먼저 npm run sync 를 돌려 주세요.");
  process.exit(1);
}

for (const file of full) await save(path.join(OUT, "weeks", `${file.week}.json`), file);
const { boxes, kinds, facts, told } = merge(full);
await save(path.join(OUT, "boxes.json"), boxes);
await save(path.join(OUT, "kinds.json"), kinds);
await save(path.join(OUT, "facts.json"), { sample, ...facts });
await save(path.join(OUT, "told.json"), told);
await save(path.join(OUT, "asked.json"), askedOf(full));

if (skipped.size > 0) console.log(`다루지 않는 AI 의 답은 건너뛰었습니다: ${[...skipped].join(", ")}`);
const withDaman = boxes.filter((b) => b.damans.length > 0).length;
console.log(`${full.length}주 · 답 ${facts.answers}개 · 제품 ${boxes.length}개(다만이 있는 것 ${withDaman}개) → ${path.relative(ROOT, OUT)}`);
console.log(`권한 ${facts.picks}번 가운데 다만이 한마디도 없던 것 ${facts.silent}번 · 두 곳 이상이 권했고 다만이 있는 제품 ${facts.uneven.boxes}개 가운데 말을 빼놓은 곳이 있는 것 ${facts.uneven.missed}개`);
console.log(`돌려보내는 이야기: 읽은 답 ${facts.back.answers}개 가운데 꺼낸 답 ${facts.back.said}개 · 며칠 안인지까지 ${facts.back.days}개 · 7일이라고 ${facts.back.seven}개`);
console.log(`이레 뒤 또 권한 제품의 다만 ${facts.again.cases}개 가운데 다시 말한 것 ${facts.again.again}개 · 비슷한 말조차 없던 것 ${facts.again.gone}개`);
if (facts.lead) console.log(`첫 화면: ${boxes.find((b) => b.slug === facts.lead!.slug)?.name} — ${facts.lead.ai} 에게 물어본 경우`);
