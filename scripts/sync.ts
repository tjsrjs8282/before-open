// GenRank.com 에서 새로 잰 주의 답을 받아 .cache/genrank/<주>/<질문>.json 에 둔다.
//   npm run sync                 최근 9주 가운데 없는 것을 모두(몫이 끝나면 멈추고 다음에 잇는다)
//   npm run sync -- --weeks 1    가장 새 주만
//   npm run sync -- --again      저장소에 담긴 주 가운데 옛 규칙으로 뽑은 질문을 다시 — 규칙(week.ts 의 RULES)이 바뀌었을 때
//
// 답 전문은 저장소에 올리지 않는다(.gitignore). 이어서 npm run data 를 돌리면 짧은 인용만 뽑아 data/ 에 쓴다.

import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { RULES, type WeekFile } from "../lib/daman/week.ts";
import { ApiError, createClient, QuotaError } from "../lib/genrank/client.ts";
import { doneWeeks, planSync } from "../lib/genrank/plan.ts";
import { QUESTIONS } from "../lib/goods.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE = path.join(ROOT, ".cache/genrank");
const envFile = path.join(ROOT, ".env.local");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const at = process.argv.indexOf("--weeks");
const WEEKS = at > 0 ? Math.max(1, Math.min(26, Number(process.argv[at + 1]) || 1)) : 9;
const AGAIN = process.argv.includes("--again");

const keptOf = (week: string) => path.join(ROOT, "data/weeks", `${week}.json`);

const fileOf = (week: string, slug: string) => path.join(CACHE, week, `${slug}.json`);
const store = async (week: string, slug: string, value: unknown) => {
  const file = fileOf(week, slug);
  await mkdir(path.dirname(file), { recursive: true });
  // 쓰다가 끊겨도 반쪽 파일이 남지 않게 옆에 쓰고 바꿔 끼운다
  await writeFile(`${file}.part`, JSON.stringify(value), "utf8");
  await rename(`${file}.part`, file);
};

const quotaLine = (error: QuotaError): string => {
  const at = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", hourCycle: "h23" });
  return `몫을 다 썼습니다. ${error.retryAt ? at.format(new Date(error.retryAt)) : "내일"}부터 같은 명령으로 이어집니다.`;
};

const main = async (): Promise<number> => {
  const client = createClient({ key: process.env.GENRANK_API_KEY ?? "", base: process.env.GENRANK_API_BASE || undefined, log: (line) => console.log(`  ${line}`) });
  const done = doneWeeks(await client.runs(AGAIN ? 26 : Math.min(26, WEEKS + 2)));
  const weeks = AGAIN ? done.filter((week) => existsSync(keptOf(week))) : done.slice(0, WEEKS);
  if (weeks.length === 0) {
    console.log("다 잰 주가 아직 없습니다.");
    return 0;
  }

  // 전문은 없어도 이미 뽑아 둔 질문은 다시 받지 않는다 — 깃허브에서 도는 갱신은 .cache 없이 시작한다
  const kept = new Set<string>();
  const old = new Set<string>();
  for (const week of weeks) {
    if (!existsSync(keptOf(week))) continue;
    for (const q of (JSON.parse(await readFile(keptOf(week), "utf8")) as WeekFile).questions) (AGAIN && q.rules !== RULES ? old : kept).add(`${week}/${q.slug}`);
  }
  // 다시 받을 때는 담겨 있던 것만 — 그 주에 재지 않은 질문까지 묻느라 몫을 쓰지 않는다
  const has = (week: string, slug: string) => kept.has(`${week}/${slug}`) || existsSync(fileOf(week, slug)) || (AGAIN && !old.has(`${week}/${slug}`));
  const steps = planSync(weeks, QUESTIONS, has, done[0]);
  const need = steps.reduce((n, s) => n + s.slugs.length, 0);
  console.log(`다 잰 주 ${weeks.length}개(${weeks.at(-1)} ~ ${weeks[0]}) · 받을 답 ${need}개`);

  let got = 0;
  try {
    for (const step of steps) {
      if (step.bulk) {
        // 한 번에 받는 질문 수만큼 몫이 준다 — 남은 몫을 넘으면 통째로 거절되니 맞춰서 묻는다
        const { day, month } = client.left();
        const room = Math.min(day ?? Infinity, month ?? Infinity);
        const slugs = step.slugs.slice(0, Math.max(1, room));
        const { results, missing } = await client.latest(slugs);
        for (const r of results) {
          if (r.week_start !== step.week) continue; // 재는 중인 주가 섞여 오면 다 잰 뒤에 받는다
          await store(r.week_start, r.question.slug, r);
          got++;
        }
        for (const slug of missing) await store(step.week, slug, null);
        if (missing.length > 0) console.warn(`  GenRank.com 에 없는 질문 ${missing.length}개: ${missing.join(", ")}`);
      } else {
        const slug = step.slugs[0]!;
        try {
          await store(step.week, slug, await client.question(slug, step.week));
          got++;
        } catch (error) {
          if (!(error instanceof ApiError) || error.code !== "NOT_FOUND") throw error;
          console.warn(`  GenRank.com 에 없는 질문: ${slug}`);
          await store(step.week, slug, null);
        }
      }
      const { day, month } = client.left();
      console.log(`  ${got}/${need} · ${step.week}${step.bulk ? "" : ` ${step.slugs[0]}`} · 남은 몫 오늘 ${day ?? "?"} 이번 달 ${month ?? "?"}`);
    }
  } catch (error) {
    if (!(error instanceof QuotaError)) throw error;
    console.log(quotaLine(error));
  }
  return got;
};

main().then(
  (got) => console.log(`새로 받은 답 ${got}개`),
  (error: unknown) => {
    // 몫이 끝난 것은 잘못이 아니다 — 받아 둔 것은 그대로고 다음에 잇는다
    if (error instanceof QuotaError) return console.log(quotaLine(error));
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  },
);
