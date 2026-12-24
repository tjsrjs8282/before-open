// AI 답 하나를 위에서부터 읽으며 '다만'과 '확인하라'는 말을 모으고, 그 말이 어느 제품 이야기인지 따라간다.
//
// 어느 제품 이야기인지 또렷하지 않으면 버린다.
//  - 한 문장에 제품이 둘이면, 남긴 절에 하나만 있을 때만 받는다.
//  - 'A보다 무겁습니다' 의 A 는 주인이 아니다.
//  - 이름을 못 알아본 제품의 자리에 적힌 말은 누구에게도 붙이지 않는다.
//  - 주인이 없는 말은 물건 전체를 두고 한 말일 때만 받는다.

import type { Answer } from "../genrank/types.ts";
import { isBad, labelOf, type NoteKind, pick, turnsBack } from "./pick.ts";
import { type Block, blocksOf, HEAD_WORD, isClause, sentencesOf } from "./text.ts";
import { type TopicId, topicOf } from "./topics.ts";
import { createWho, only } from "./who.ts";

export interface Note {
  /** 제품 — 제품을 가리지 않는 말이면 null */
  entity: string | null;
  kind: NoteKind;
  topic: TopicId;
  quote: string;
  /** 문장의 앞 절을 덜어 냈다 */
  cut: boolean;
  /** 스티커에 앞세울 만한가 — 클수록 먼저 */
  weight: number;
}

export interface Read {
  /** 이 답이 권한 제품 — 나온 차례대로 */
  named: string[];
  notes: Note[];
}

type Heading = Extract<Block, { kind: "heading" }>;
type Row = Extract<Block, { kind: "row" }>;
type Line = Extract<Block, { kind: "line" }>;

/** 지금 읽는 글의 주인. lost — 이름을 알아보지 못한 제품의 자리다 */
interface Owner {
  slug: string | null;
  lost: boolean;
}

/** 제품이 적힌 줄. open — 같은 높이의 다음 줄도 이 제품 이야기다(이름만 있는 줄, 글머리 없이 '이름 : 설명' 인 줄) */
interface Item extends Owner {
  depth: number;
  open: boolean;
}

/** 지금 읽는 자리 */
interface Place {
  head: Owner & { level: number };
  headLabel: NoteKind | null;
  /** 제품 이름이 제목으로 놓이는 높이 — 같은 높이의 낯선 제목은 모르는 제품이다 */
  productLevel: number;
  item: Item | null;
  /** own — 글머리 없이 홀로 선 '아쉬운 점'. 같은 높이의 다음 줄까지 미친다 */
  itemLabel: { depth: number; kind: NoteKind; own: boolean } | null;
  /** 바로 앞 문단이 제품 하나만 말했으면 그 제품 — 다음 문단이 '다만' 으로 시작할 때 잇는다 */
  before: string | null;
}

/** 여러 제품에 걸친 말이 모이는 제목 */
const GENERAL_HEAD = /구매\s*전|고르|선택\s*(?:기준|방법|팁|가이드)|체크|확인|기준|비교|정리|요약|결론|마무리|팁|참고|어떤\s*(?:걸|제품|모델)|추천\s*대상|상황별|총평|한눈에|이렇게/;

/** 제품이 아니라 갈래를 부르는 줄머리 — '흡입력' · '배터리 시간' · '세척 방식' */
const ASPECT = /(?:력|성|량|음|감|크기|무게|높이|두께|시간|방식|구성|색상|소재|재질|디자인|배터리|가격|보증|A\/?S|앱|도크|필터|관리|세척|청소|설치|연결|통화|질|화면|밝기|해상도|착용|휴대|호환|기능|성능|구독|평|점|이유|대상|용도|포인트|모드)$/;

/** 표시 없이 온 글에서 홀로 선 짧은 줄은 제목이거나 이름이다 — 문장도, 값을 적은 줄도 아니다 */
const isTitle = (text: string): boolean => text.length <= 60 && !/[.!?…]$/.test(text) && !isClause(text) && !/\d[\d,.]*\s*(?:만\s*원|원|%|점)/.test(text);

export const readAnswer = (answer: Answer, goods = ""): Read => {
  const who = createWho(answer.entities, goods);
  const blocks = blocksOf(answer.response_text);
  const tables = tablesOf(blocks, (cell) => (cell.length <= 60 ? who.one(cell) : null));
  const isAspect = aspectsOf(blocks);
  const notes: Note[] = [];
  const at: Place = { head: { level: 0, slug: null, lost: false }, headLabel: null, productLevel: 0, item: null, itemLabel: null, before: null };

  /** 한 덩이의 글을 문장마다 보고, 다 읽었을 때 누구 이야기였는지 돌려준다 */
  const take = (text: string, owner: Owner, label: NoteKind | null): Owner => {
    let { slug: now, lost } = owner;
    let afterBad = false;
    for (const sentence of sentencesOf(text)) {
      const mine = who.subjects(sentence, now);
      const got = pick(sentence, label, afterBad);
      afterBad = isBad(sentence);
      const one = only(mine);
      if (one) {
        now = one;
        lost = false;
      } else if (mine.length === 0 && who.strange(sentence, now)) {
        // 모르는 제품 이야기로 넘어갔다 — 아는 이름이 다시 나올 때까지 버린다
        now = null;
        lost = true;
      }
      if (!got || lost) continue;
      const entity = mine.length > 0 && !one ? only(who.subjects(got.quote, now)) : now;
      if (!entity && (who.find(sentence).length > 0 || (got.kind === "but" && !who.aboutAll(got.quote)))) continue;
      notes.push({ entity, kind: got.kind, topic: topicOf(got.quote), quote: got.quote, cut: got.cut, weight: got.weight });
    }
    return { slug: now, lost };
  };

  /** '견본 R10 의 단점' 처럼 이름 뒤에 붙은 갈래 */
  const labelAfter = (text: string, slug: string): NoteKind | null => {
    const last = who.find(text).findLast((h) => h.slug === slug);
    return last ? labelOf(text.slice(last.end).replace(/^\s*(?:의|은|는|[-–—,:])?\s*/, "")) : null;
  };

  const readHeading = ({ level, text }: Heading) => {
    at.item = null;
    at.itemLabel = null;
    const kind = labelOf(text);
    at.headLabel = kind;
    if (kind) {
      // '단점' 은 바로 위 제품의 것, '구매 전 체크포인트' 는 모두의 것이다
      if (level < at.head.level || (kind === "check" && level === at.head.level)) at.head = { level, slug: null, lost: false };
      return;
    }
    const slug = who.one(text);
    if (slug) {
      at.productLevel = level;
      at.head = { level, slug, lost: false };
      at.headLabel = labelAfter(text, slug);
      return;
    }
    // '장점' 처럼 제품마다 되풀이되는 제목은 주인을 바꾸지 않는다
    if (isAspect(text)) return;
    const general = GENERAL_HEAD.test(text);
    const lost = !general && (level === at.productLevel || who.strange(text, null));
    if (general || lost || level <= at.head.level || at.head.level === 0) at.head = { level, slug: null, lost };
  };

  const readRow = ({ table, heads, cells }: Row) => {
    const { above, nameAt } = tables.get(table)!;
    if (above || nameAt >= 0) at.item = null; // 제품을 늘어놓은 표 뒤의 글은 앞 제품 이야기가 아니다
    const rowLabel = labelOf(cells[0] ?? "");
    const rowSlug = nameAt >= 0 ? who.one(cells[nameAt] ?? "") : null;
    for (const [i, whole] of cells.entries()) {
      if (!whole) continue;
      // 칸 안에 '단점: …' 이라고 적기도 한다
      const pair = pairOf(whole);
      const inner = pair ? labelOf(pair.front) : null;
      const cell = pair && inner ? pair.rest : whole;
      const label = inner ?? labelOf(heads[i] ?? "") ?? (i > 0 ? rowLabel : null);
      // 제품이 위에 늘어선 표 → 칸 위의 제품, 이름 칸이 있는 표 → 그 줄의 제품, 제품이 없는 표 → 표가 놓인 자리의 제품
      const slug = above ? (above[i] ?? null) : rowSlug;
      if (slug) take(cell, { slug, lost: false }, label);
      else if (!above && nameAt < 0) take(cell, at.item ?? at.head, label);
    }
  };

  const readLine = ({ depth, bullet, text }: Line, previous: string | null) => {
    if (at.item && (depth < at.item.depth || (depth === at.item.depth && !bullet && !at.item.open))) at.item = null;
    if (at.itemLabel && (depth < at.itemLabel.depth || (depth === at.itemLabel.depth && !at.itemLabel.own))) at.itemLabel = null;

    const bare = labelOf(text.replace(/\s*[:：]$/, ""));
    if (bare) {
      at.itemLabel = { depth, kind: bare, own: !bullet };
      // '구매 전 체크포인트' 부터는 모두의 이야기다
      if (bare === "check" && !bullet) {
        at.item = null;
        at.head = { level: at.head.level, slug: null, lost: false };
      }
      return;
    }
    if (isTitle(text) && !pairOf(text) && who.find(text).length === 0 && !isAspect(text)) {
      const general = GENERAL_HEAD.test(text);
      at.itemLabel = null;
      if (general && !bullet) {
        at.item = null;
        at.head = { level: at.head.level, slug: null, lost: false };
      } else if (at.item?.depth === depth && at.item.open) {
        at.item = { depth, slug: null, lost: true, open: true };
      }
      return;
    }

    const { item, head } = at;
    const base: Owner = item && (depth > item.depth || !bullet) ? item : head;
    const label = at.itemLabel?.kind ?? at.headLabel;
    const pair = pairOf(text);
    if (pair) {
      // '아쉬운 점: …' 은 바로 앞 제품 이야기다
      const kind = labelOf(pair.front);
      if (kind) {
        take(pair.rest, item ?? base, kind);
        return;
      }
      const slug = who.one(pair.front);
      if (slug) {
        at.item = { depth, slug, lost: false, open: !bullet };
        at.itemLabel = null;
        take(pair.rest, at.item, labelAfter(pair.front, slug) ?? at.headLabel);
        return;
      }
      // 제품이 늘어선 자리의 낯선 줄머리는 이름을 못 알아본 제품이다 — 그 아래 줄까지 버린다
      if (who.strange(pair.front, base.slug) || (item?.depth === depth && !isAspect(pair.front))) {
        at.item = { depth, slug: null, lost: true, open: !bullet };
        return;
      }
    }

    const hits = who.subjects(text, base.slug);
    const lone = only(hits);
    const start = hits[0]?.start ?? 0;
    // '드리미 L50s Pro Ultra' 처럼 이름만 있는 줄은 아래 줄들의 주인이다
    if (lone && text.length <= 80 && !/[.!?]$/.test(text) && !isClause(text)) {
      at.item = { depth, slug: lone, lost: false, open: true };
      at.itemLabel = null;
      return;
    }
    if (lone && bullet && start <= 2) at.item = { depth, slug: lone, lost: false, open: false };

    const carried = previous !== null && !base.slug && !base.lost && turnsBack(text);
    const owner: Owner = lone && start <= 12 ? { slug: lone, lost: false } : carried ? { slug: previous, lost: false } : base;
    const end = take(text, owner, label);
    if (!bullet && !end.lost && (lone || carried)) at.before = end.slug;
  };

  for (const block of blocks) {
    const previous = at.before;
    at.before = null;
    if (block.kind === "heading") readHeading(block);
    else if (block.kind === "row") readRow(block);
    else readLine(block, previous);
  }
  return { named: [...new Set(answer.entities.map((e) => e.slug))], notes };
};

/** '줄머리: 글' 로 가른다 */
const pairOf = (text: string): { front: string; rest: string } | null => {
  const m = /^([^:：\n]{1,60}?)\s*[:：]\s+(.+)$/s.exec(text) ?? /^([^:：\n]{1,24}?)[:：](\D.+)$/s.exec(text);
  return m ? { front: m[1]!, rest: m[2]! } : null;
};

/** 갈래를 부르는 줄머리와 제목을 가린다 — 답 안에서 되풀이되면 갈래다. 제품 이름은 한 번 나온다 */
const aspectsOf = (blocks: readonly Block[]): ((front: string) => boolean) => {
  const times = new Map<string, number>();
  for (const b of blocks) {
    const front = b.kind === "heading" ? b.text : b.kind === "line" ? pairOf(b.text)?.front : undefined;
    if (front) times.set(front, (times.get(front) ?? 0) + 1);
  }
  return (front) => HEAD_WORD.test(front) || ASPECT.test(front) || (times.get(front) ?? 0) > 1;
};

/** 표 하나의 꼴 */
interface Table {
  /** 제품 이름이 놓인 칸 — 없으면 -1 */
  nameAt: number;
  /** 칸 위에 적힌 제품 — 제품이 위에 늘어선 표가 아니면 null */
  above: (string | null)[] | null;
}

/** 표마다 제품이 어디에 있는지 먼저 본다. nameIn — 칸에 제품이 하나만 적혀 있으면 그 제품 */
const tablesOf = (blocks: readonly Block[], nameIn: (cell: string) => string | null): Map<number, Table> => {
  const rows = new Map<number, Row[]>();
  for (const b of blocks) if (b.kind === "row") rows.set(b.table, [...(rows.get(b.table) ?? []), b]);

  const out = new Map<number, Table>();
  for (const [table, list] of rows) {
    const heads = list[0]!.heads;
    const above = heads.map(nameIn);
    if (above.some(Boolean)) {
      out.set(table, { above, nameAt: -1 });
      continue;
    }
    // 이름 칸은 제품이 가장 많이 적힌 칸이다 — '참고할 점' 칸에서 다른 제품을 부르는 일이 있다
    const counts = Array.from({ length: Math.max(...list.map((r) => r.cells.length)) }, (_, i) =>
      labelOf(heads[i] ?? "") ? 0 : list.filter((r) => nameIn(r.cells[i] ?? "")).length,
    );
    const most = Math.max(...counts);
    out.set(table, { above: null, nameAt: most > 0 ? counts.indexOf(most) : -1 });
  }
  return out;
};
