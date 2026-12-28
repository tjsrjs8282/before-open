// 여러 주의 자료를 제품 상자로 합치고, 모두에게 보일 숫자를 센다.

import type { Day } from "../dates.ts";
import { GOODS, goodsOf } from "../goods.ts";
import { AI_IDS, type AiId } from "./ai.ts";
import { type Again, againOf, type Forgot, forgotOf } from "./again.ts";
import { alike, echoes, twins } from "./alike.ts";
import { tellsDays, tellsSeven } from "./back.ts";
import { type Box, type Daman, quietOf, type Saying, timesOf, viewFor } from "./box.ts";
import { isProduct } from "./names.ts";
import { facetOf, type TopicId, touches } from "./topics.ts";
import { tracesOf } from "./traces.ts";
import { RULES, type WeekFile, type WeekNote } from "./week.ts";

export interface Kind {
  key: string;
  questions: { slug: string; text: string }[];
  /** 제품을 가리지 않는 말 */
  damans: Daman[];
  checks: Saying[];
  /** 이 갈래의 제품 상자 — '다만'이 하나라도 붙은 것. 많이 권해진 차례 */
  boxes: string[];
  /** 여러 번 권해졌는데 또렷한 '다만'을 찾지 못한 것 — 많이 권해진 차례 */
  quiet: string[];
}

export interface Facts {
  weeks: Day[];
  /** 제품을 하나라도 권한 답 */
  answers: number;
  /** 권한 횟수 — 답 하나가 제품 하나를 권하면 1 */
  picks: number;
  /** 그 가운데 그 제품을 두고 '다만' 을 한마디도 하지 않은 것이 확실한 횟수 — 버린 말까지 뒤져도 나쁜 말이 없다 */
  silent: number;
  /** 곳마다 나눠 센 것 */
  byAi: Partial<Record<AiId, { picks: number; silent: number }>>;
  /** 두 곳 이상이 권했고 '다만'이 적힌 제품의 수와, 그 가운데 그 말을 한 가지도 건드리지 않고 권한 곳이 있는 제품의 수 */
  uneven: { boxes: number; missed: number };
  /** 산 물건을 돌려보내는 이야기 — 읽어 본 답, 그 이야기를 꺼낸 답, 며칠 안인지까지 적은 답, 법이 정한 7일을 적은 답 */
  back: { answers: number; said: number; days: number; seven: number };
  /** 이레 뒤 같은 것을 또 권하면서 지난주의 '다만' 을 다시 말했나 */
  again: Again;
  /** 지난주에는 하고 이번 주에는 하지 않은 말의 보기 */
  forgot: Forgot[];
  /** 첫 화면에 놓을 상자 */
  lead: { slug: string; ai: AiId } | null;
}

/** 돌려보내는 이야기를 꺼낸 답 하나 — 여러 문장이면 며칠 안인지를 적은 문장으로 */
export interface Told extends Saying {
  /** 새 주부터 세어 몇 번째 답인가(0부터) — 답을 늘어놓은 그림에서 제자리에 칠한다 */
  n: number;
  /** 며칠 안인지까지 적었다 */
  days?: true;
}

export interface Merged {
  boxes: Box[];
  kinds: Kind[];
  facts: Facts;
  /** 돌려보내는 이야기를 꺼낸 답 모두 — facts.back.said 와 수가 같다 */
  told: Told[];
}

const hash = (s: string): string => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return (h >>> 0).toString(36);
};

interface Heard {
  saying: Saying;
  topic: TopicId;
  weight: number;
}

const byNew = (a: Day, b: Day) => (a < b ? 1 : a > b ? -1 : 0);

/** 그 AI 가 그 주에 넓게 건드린 이야기 — 갈래 이름과, 뽑지 못한 말의 낱말(alike.ts 의 traceOf) */
type Near = Map<AiId, Map<Day, Set<string>>>;

interface Story {
  id: string;
  list: Heard[];
}

/** 작은 묶음의 말이 모두 큰 묶음의 어느 말과 닮았으면 한 장으로 합친다 */
const join = (stories: readonly Story[]): Story[] => {
  const all = stories.map((s) => ({ id: s.id, list: [...s.list] })).sort((a, b) => b.list.length - a.list.length);
  for (let i = all.length - 1; i > 0; i--) {
    const small = all[i]!;
    const big = all.slice(0, i).find((s) => small.list.every((h) => s.list.some((k) => twins(k.saying.quote, h.saying.quote))));
    if (!big) continue;
    big.list.push(...small.list);
    all.splice(i, 1);
  }
  return all;
};

/** 같은 이야기를 한 장으로 묶는다 — 무엇에 대한 말인지로 먼저, 가를 수 없으면 낱말이 닮았는지로 */
const damansOf = (heard: readonly Heard[], near: Near = new Map()): Daman[] => {
  const groups = new Map<string, Heard[]>();
  const loose: { id: string; topic: TopicId; quote: string }[] = [];
  for (const h of heard) {
    let id = facetOf(h.topic, h.saying.quote);
    if (id === null) {
      const known = loose.find((l) => l.topic === h.topic && alike(l.quote, h.saying.quote));
      id = known?.id ?? `${h.topic}-${hash(h.saying.quote.replace(/[^0-9a-z가-힣]/gi, ""))}`;
      if (!known) loose.push({ id, topic: h.topic, quote: h.saying.quote });
    }
    const list = groups.get(id);
    if (list) list.push(h);
    else groups.set(id, [h]);
  }
  const out: { daman: Daman; score: number }[] = [];
  for (const { id, list } of join([...groups].map(([id, list]) => ({ id, list })))) {
    list.sort((a, b) => b.weight - a.weight || byNew(a.saying.week, b.saying.week) || a.saying.quote.length - b.saying.quote.length);
    const lead = list[0]!;
    const said: Daman["said"] = {};
    const newest = new Map<AiId, Heard>();
    for (const h of list) {
      const weeks = (said[h.saying.ai] ??= []);
      if (!weeks.includes(h.saying.week)) weeks.push(h.saying.week);
      const known = newest.get(h.saying.ai);
      if (!known || h.saying.week > known.saying.week) newest.set(h.saying.ai, h);
    }
    for (const weeks of Object.values(said)) weeks.sort(byNew);
    const others = [...newest.values()]
      .map((h) => h.saying)
      .filter((s) => !(s.ai === lead.saying.ai && s.quote === lead.saying.quote) && s.quote !== lead.saying.quote)
      .sort((a, b) => byNew(a.week, b.week));
    const first = list.reduce((w, h) => (h.saying.week < w ? h.saying.week : w), lead.saying.week);
    const quotes = [...new Set(list.map((h) => h.saying.quote))];
    const maybe: NonNullable<Daman["maybe"]> = {};
    for (const [ai, weeks] of near) {
      const hit = [...weeks]
        .filter(([week, traces]) => !said[ai]?.includes(week) && quotes.some((quote) => touches(traces, quote) || [...traces].some((t) => echoes(t, quote))))
        .map(([week]) => week);
      if (hit.length > 0) maybe[ai] = hit.sort(byNew);
    }
    out.push({
      daman: { id, topic: lead.topic, lead: lead.saying, others, said, ...(Object.keys(maybe).length > 0 && { maybe }), first },
      score: Object.keys(said).length * 4 + lead.weight,
    });
  }
  return out.sort((a, b) => b.score - a.score || a.daman.id.localeCompare(b.daman.id, "ko")).map((x) => x.daman);
};

/** 확인하라는 말 — 갈래마다 하나, 새것부터 */
const checksOf = (heard: readonly Heard[], max: number): Saying[] => {
  const best = new Map<string, Heard>();
  for (const h of heard) {
    const id = facetOf(h.topic, h.saying.quote) ?? `${h.topic}-${hash(h.saying.quote)}`;
    const known = best.get(id);
    if (!known || h.weight > known.weight || (h.weight === known.weight && h.saying.week > known.saying.week)) best.set(id, h);
  }
  return [...best.values()]
    .sort((a, b) => b.weight - a.weight || byNew(a.saying.week, b.saying.week) || a.saying.quote.localeCompare(b.saying.quote, "ko"))
    .slice(0, max)
    .map((h) => h.saying);
};

const CHECKS_MAX = 5;
/** 이만큼은 권해져야 '다만' 이 없는 채로도 상자를 만든다 */
export const QUIET_MIN = 3;

export const merge = (files: readonly WeekFile[]): Merged => {
  const weeks = [...files].sort((a, b) => byNew(a.week, b.week));

  interface Draft {
    slug: string;
    name: string;
    goods: string;
    questions: Set<string>;
    picked: Partial<Record<AiId, Set<Day>>>;
    near: Near;
    /** 그 AI 가 그 주에 한 답 모두에서 한마디도 없던 것이 확실한가 — 한 주에 두 질문으로 권하기도 한다 */
    silent: Map<string, boolean>;
    buts: Heard[];
    checks: Heard[];
  }
  const drafts = new Map<string, Draft>();
  const general = new Map<string, { buts: Heard[]; checks: Heard[] }>();
  const texts = new Map<string, string>();
  const told: Told[] = [];
  const facts: Facts = { weeks: weeks.map((w) => w.week), answers: 0, picks: 0, silent: 0, byAi: {}, uneven: { boxes: 0, missed: 0 }, back: { answers: 0, said: 0, days: 0, seven: 0 }, again: againOf(weeks), forgot: forgotOf(weeks, 3), lead: null };

  for (const file of weeks) {
    for (const question of file.questions) {
      const goods = goodsOf(question.slug);
      if (!goods) continue;
      if (!texts.has(question.slug)) texts.set(question.slug, question.text);

      for (const answer of question.answers) {
        const products = answer.named.filter((slug) => isProduct(question.names[slug] ?? ""));
        if (products.length > 0) {
          facts.answers++;
          // 옛 규칙으로 뽑아 둔 답은 돌려보내는 이야기를 아직 읽지 않은 것이다
          if ((question.rules ?? 0) >= RULES) {
            const back = (answer.back ?? []).filter((b) => b.about !== "open");
            facts.back.answers++;
            const best = back.find(tellsDays) ?? back[0];
            if (best) {
              facts.back.said++;
              told.push({ n: facts.back.answers - 1, ai: answer.ai, week: file.week, q: question.slug, quote: best.quote, ...(tellsDays(best) && { days: true as const }) });
            }
            if (back.some(tellsDays)) facts.back.days++;
            if (back.some(tellsSeven)) facts.back.seven++;
          }
        }
        const heardOf = (n: WeekNote): Heard => ({
          saying: { ai: answer.ai, week: file.week, q: question.slug, quote: n.quote, ...(n.cut ? { cut: true as const } : {}) },
          topic: n.topic,
          weight: n.weight,
        });

        for (const slug of products) {
          let d = drafts.get(slug);
          if (!d) {
            d = { slug, name: question.names[slug]!, goods: goods.key, questions: new Set(), picked: {}, near: new Map(), silent: new Map(), buts: [], checks: [] };
            drafts.set(slug, d);
          }
          d.questions.add(question.slug);
          (d.picked[answer.ai] ??= new Set()).add(file.week);
          const mine = answer.notes.filter((n) => n.on === slug);
          const buts = mine.filter((n) => n.kind === "but");
          d.buts.push(...buts.map(heardOf));
          d.checks.push(...mine.filter((n) => n.kind === "check").map(heardOf));

          const { own, all: traces } = tracesOf(answer, slug);
          if (traces.length > 0) {
            const weeksOf = d.near.get(answer.ai) ?? new Map<Day, Set<string>>();
            weeksOf.set(file.week, new Set([...(weeksOf.get(file.week) ?? []), ...traces]));
            d.near.set(answer.ai, weeksOf);
          }

          const silent = buts.length === 0 && own.length === 0;
          const count = (facts.byAi[answer.ai] ??= { picks: 0, silent: 0 });
          facts.picks++;
          count.picks++;
          if (silent) {
            facts.silent++;
            count.silent++;
          }
          const when = `${answer.ai} ${file.week}`;
          d.silent.set(when, silent && d.silent.get(when) !== false);
        }

        let g = general.get(goods.key);
        if (!g) general.set(goods.key, (g = { buts: [], checks: [] }));
        for (const n of answer.notes) if (!n.on) (n.kind === "but" ? g.buts : g.checks).push(heardOf(n));
      }
    }
  }

  const every: Box[] = [];
  for (const d of drafts.values()) {
    const picked: Box["picked"] = {};
    for (const ai of AI_IDS) {
      const set = d.picked[ai];
      if (set) picked[ai] = [...set].sort(byNew);
    }
    const damans = damansOf(d.buts, d.near);
    every.push({ slug: d.slug, name: d.name, goods: d.goods, questions: [...d.questions], picked, damans, checks: checksOf(d.checks, CHECKS_MAX), ...(damans.length === 0 && { silent: [...d.silent.values()].filter(Boolean).length }) });
  }
  // 한두 번 스치고 말이 없던 이름은 상자로 만들지 않는다
  const boxes = every.filter((b) => b.damans.length > 0 || timesOf(b) >= QUIET_MIN).sort((a, b) => a.name.localeCompare(b.name, "ko"));

  const kinds: Kind[] = GOODS.map((g) => {
    const mine = boxes.filter((b) => b.goods === g.key).sort((a, b) => timesOf(b) - timesOf(a));
    const notes = general.get(g.key) ?? { buts: [], checks: [] };
    return {
      key: g.key,
      questions: g.questions.filter((q) => texts.has(q)).map((q) => ({ slug: q, text: texts.get(q)! })),
      damans: damansOf(notes.buts),
      checks: checksOf(notes.checks, CHECKS_MAX + 2),
      boxes: mine.filter((b) => b.damans.length > 0).map((b) => b.slug),
      quiet: mine.filter((b) => quietOf(b)).map((b) => b.slug),
    };
  }).filter((k) => k.boxes.length + k.quiet.length + k.damans.length + k.checks.length > 0);

  for (const b of boxes) {
    const ais = Object.keys(b.picked) as AiId[];
    if (ais.length < 2 || b.damans.length === 0) continue;
    facts.uneven.boxes++;
    if (ais.some((ai) => b.damans.every((d) => !d.said[ai] && !d.maybe?.[ai]))) facts.uneven.missed++;
  }

  // 첫 화면 — 가장 여러 곳이 말했는데, 자주 권하면서도 한 번도 말하지 않은 곳이 있는 상자
  let best = -1;
  for (const b of boxes) {
    for (const ai of Object.keys(b.picked) as AiId[]) {
      const view = viewFor(b, ai);
      const never = view.stickers.filter((s) => s.heard === "never");
      if (never.length === 0) continue;
      const sayers = new Set(never.flatMap((s) => Object.keys(s.daman.said))).size;
      const fits = never.slice(0, 3).every((s) => s.daman.lead.quote.length <= 76) ? 6 : 0;
      // 많이 묻는 곳을 앞세운다 — 처음 온 사람이 바로 제 이야기로 읽게
      const known = ai === "chatgpt" ? 5 : ai === "naver-briefing" || ai === "claude" || ai === "gemini" ? 3 : 0;
      const order = GOODS.length - GOODS.findIndex((g) => g.key === b.goods);
      // 스티커가 석 장은 붙어 있어야 이 화면이 무엇인지 보인다
      const score = Math.min(never.length, 3) * 12 + Math.min(never.length, 5) * 4 + sayers * 5 + Math.min(view.picked, 6) * 3 + fits + Math.min(timesOf(b), 12) + known + order / 10;
      if (score > best) {
        best = score;
        facts.lead = { slug: b.slug, ai };
      }
    }
  }

  return { boxes, kinds, facts, told };
};
