// AI 답 하나를 위에서부터 읽으며 '다만'과 '확인하라'는 말을 모으고, 그 말이 어느 제품 이야기인지 따라간다.
//
// 어느 제품 이야기인지 또렷하지 않으면 버린다.
//  - 한 문장에 제품이 둘이면, 남긴 절에 하나만 있을 때만 받는다. 그다음 문장의 '다만'은 그 제품의 자리일 때만 받는다.
//  - 'A보다 무겁습니다' 의 A 는 주인이 아니다.
//  - 이름을 못 알아본 제품의 자리에 적힌 말은 누구에게도 붙이지 않는다.
//  - '코팅 수명은 제품마다 다르니' 처럼 모두를 두고 한 말은 어느 자리에 있든 제품에 붙이지 않는다.
//  - 주인이 없는 말은 물건 전체를 두고 한 말일 때만 받는다.
// 버린 말도 무엇에 대한 말이었는지는 near 에 적어 둔다 — 뽑지 못한 것을 '말하지 않았다' 고 하지 않으려고.

import type { Answer, NamedEntity } from "../genrank/types.ts";
import { badAt, endsWell, isBad, isNoise, type Label, labelOf, type NoteKind, pick, type Picked, turnsBack, yielded } from "./pick.ts";
import { type Block, blocksOf, HEAD_WORD, isClause, plain, sentencesOf } from "./text.ts";
import { traceOf } from "./alike.ts";
import { facetsIn, type TopicId, topicOf } from "./topics.ts";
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

/** 물건 모두를 두고 한 말이 모이는 자리 */
export const ANYONE = "*";
/** 누구 이야기인지 모르는 말이 모이는 자리 */
export const SOMEONE = "?";

export interface Read {
  /** 이 답이 권한 제품 — 나온 차례대로 */
  named: string[];
  notes: Note[];
  /** 권한 제품 가운데 글에서 이름을 찾지 못한 것 — 이 제품을 두고는 '말하지 않았다' 고 할 수 없다 */
  unread: string[];
  /**
   * 나쁜 말이 들어 있는 모든 문장이 건드린 이야기: 제품(또는 ANYONE · SOMEONE) → 이야기들.
   * 또렷하지 않아 버린 말까지 넓게 적는다. 'AI 가 이 말을 하지 않았다' 고 하려면 여기에도 없어야 한다.
   */
  near: Record<string, string[]>;
}

type Heading = Extract<Block, { kind: "heading" }>;
type Row = Extract<Block, { kind: "row" }>;
type Line = Extract<Block, { kind: "line" }>;

/** 지금 읽는 글의 주인. lost — 이름을 알아보지 못한 제품의 자리다 */
interface Owner {
  slug: string | null;
  lost: boolean;
  /** 같은 자리에 함께 적힌 제품 — '견본 V7 (또는 V9)'. 말의 주인은 아니지만 이들을 두고도 '말하지 않았다' 고 할 수 없다 */
  also?: readonly string[];
}
const NOBODY: Owner = { slug: null, lost: false };
const LOST: Owner = { slug: null, lost: true };

/** 제품이 적힌 줄. open — 같은 높이의 다음 줄도 이 제품 이야기다(이름만 있는 줄, 글머리 없이 '이름 : 설명' 인 줄) */
interface Item extends Owner {
  depth: number;
  open: boolean;
}

/** 지금 읽는 자리 */
interface Place {
  head: Owner & {
    level: number;
    /** 글머리에서 온 제목이면 그 깊이 — 들여쓰지 않은 새 문단에서 끝난다 */
    bullet?: number;
    /** '구매 전 체크포인트' 처럼 모두의 이야기라고 밝힌 자리 */
    general?: boolean;
  };
  headLabel: Label | null;
  /** 제품 이름이 제목으로 놓이는 높이 — 같은 높이의 낯선 제목은 모르는 제품이다 */
  productLevel: number;
  item: Item | null;
  /** 제품이 글머리로 늘어선 깊이 — 같은 깊이의 낯선 글머리도 모르는 제품이다 */
  listed: number | null;
  /** own — 글머리 없이 홀로 선 '아쉬운 점'. 같은 높이의 다음 줄까지 미친다 */
  itemLabel: { depth: number; kind: Label; own: boolean } | null;
  /** 바로 앞 문단이 제품 하나만 말했으면 그 제품 — 다음 문단이 '다만' 으로 시작할 때 잇는다 */
  before: string | null;
}

/** 여러 제품에 걸친 말이 모이는 제목 */
const GENERAL_HEAD = /구매\s*(?:전|시|팁|가이드)|고(?:르|를)|선택\s*(?:기준|방법|팁|가이드|시)|체크|확인|기준|비교|정리|요약|결론|마무리|팁|참고|어떤\s*(?:걸|제품|모델)|상황별|총평|한눈에|이렇게|공통/;

/** 제품이 아니라 갈래를 부르는 줄머리 — '흡입력' · '배터리 시간' · '세척 방식' */
const ASPECT = /(?:력|성|량|음|감|크기|무게|높이|두께|시간|방식|구성|색상|소재|재질|디자인|배터리|가격|보증|A\/?S|앱|도크|필터|관리|세척|청소|설치|연결|통화|질|화면|밝기|해상도|착용|휴대|호환|기능|성능|구독|평|점|이유|대상|용도|포인트|모드|비용|제품|평가|후기|편의|안정|보안|디자인 및 호환)$/;

/** 누구에게 권하는지를 적은 줄머리 — '열이 많은 분: …' · '가성비 우선: …' · '하나만 고르면: …' */
const CONDITION = /^(?:[가-힣\s]*)(?:가성비|입문|프리미엄|예산|실속|균형|만능|올라운드|학생|초보|종합|인기|대안|무난|고급|휴대|선물)|(?:분|사람|경우|때|면|용|쪽|우선|중시|중심|위주|사용자|가구|집|곳|추천|결론|요약|픽|선택|구매|형|급|대)$/;

/** 이름을 부르지 않았을 뿐 어느 한 제품을 두고 한 말 — '약 2.4kg이라 …' · '검색 결과에서 확인되지 않아 …' · '이런 제품은 …' */
const ONE_THING = new RegExp(
  [
    "\\d[\\d.,]*\\s*(?:kg|g|cm|mm|센티미터|밀리미터|킬로그램|그램|인치|mAh|Wh|W|와트|분|시간|L|리터|Hz|dB|데시벨|안시(?:\\s*루멘)?|루멘|℃|만\\s*원|원)(?:대)?(?:이라|라서|라\\s|이므로|이고|이며|이지만|로\\s*(?:표기|표시|등록|나와|적혀)|\\s*(?:두께|무게|길이|구성)(?:라서|이라|이므로))",
    "(?:검색|상품|제공된|확인한|확인된|표시된)\\s*(?:상품\\s*|제품\\s*)?(?:결과|정보|자료|사양)|제품\\s*정보에|상세\\s*사양에|상품명에",
    "(?:확인되지|명시되지|나와\\s*있지|제시되지)\\s*않(?!은\\s*(?:제품|모델))|(?:적혀|표시(?:돼|되어)|안내(?:돼|되어)|등록(?:돼|되어)|명시(?:돼|되어)|기재(?:돼|되어))\\s*있(?!지|는지|더라도|어도|는\\s*(?:제품|모델))",
    "^(?:이|이런|이러한|위|그|해당|나머지|둘|두|세)\\s|(?:이|위)\\s*(?:매체|자료|가격대)|한\\s*(?:자료|소비자\\s*리뷰)|(?:^|[\\s,])(?:이|그)\\s*(?:제품|모델)",
  ].join("|"),
);
/** '낮에 보려면 밝기가 부족할 수 있습니다' — 쓰는 사람의 사정을 앞세워 고르는 법을 이르는 말 */
const ADVISES = /(?:라|다|으|하|되|이|려|시|오|가)면[\s,]|(?:때|경우)(?:는|에는)?[\s,]|(?:확인|선택|고려|비교|체크)(?:하|해)|여부/;
/** '일부 제품은 …' — 한 제품이 아니라 어느 갈래의 이야기라고 밝힌 말 */
const SOME = /^(?!이런?\s|이러한\s|그\s|위\s|해당\s|나머지\s)(?:[^:：]{1,20}[:：]\s*)?(?:일부|대부분|저가|고가|보급형|\S+형|\S+\s?(?:제품|모델|방식|기종))(?:\s\S+)?(?:은|는|의\s*경우)\s/;

/** 이름 뒤에 이 말이 오면 그 제품을 권한 것이다 — '견본 V7 쪽이 더 또렷한 선택입니다' */
const BETTER = /^\s*(?:\([^)]*\)\s*)?(?:쪽이|쪽을|이|가|을|를)\s+[^,.]{0,16}?(?:더|가장|훨씬)\s*[^,.]{0,14}(?:선택|낫|나은|나을|적합|맞|유리|명확|또렷|좋)/;

/** 이름 칸의 머리 */
const NAME_HEAD = /^(?:추천(?:\s*(?:제품|모델))?|제품(?:명|\s*이름)?|모델(?:명)?|이름|브랜드|상품(?:명)?|후보)$/;

/** 표시 없이 온 글에서 홀로 선 짧은 줄은 제목이거나 이름이다 — 문장도, 값을 적은 줄도 아니다 */
const isTitle = (text: string): boolean => text.length <= 60 && !/[.…]$/.test(text) && !isClause(text.replace(/[!?]+$/, "")) && !/\d[\d,.]*\s*(?:만\s*원|원|%|점)/.test(text);

/** goods — 이 답이 다루는 물건을 부르는 말들, pool — 같은 질문에 다른 답이 부른 이름들 */
export const readAnswer = (answer: Answer, goods: readonly string[] = [], pool: readonly NamedEntity[] = []): Read => {
  const who = createWho(answer.entities, goods, pool);
  const blocks = blocksOf(answer.response_text);
  const tables = tablesOf(blocks, (cell) => (cell.length <= 60 ? who.one(cell) : null));
  const { isAspect, repeats } = frontsOf(blocks);
  const notes: Note[] = [];
  const near = new Map<string, Set<string>>();
  /** 이름 없이 한 말이 정말 물건 모두를 두고 한 말인가 — 이름을 부르지 않은 한 제품 이야기와 가른다 */
  const isWide = (text: string): boolean => !who.anyName(text) && (!ONE_THING.test(text) || SOME.test(text));
  /** '설치가 어렵다면 방문 설치가 포함된 모델도 있습니다' — 나쁜 낱말이 앞에 든 사정에만 있으면 흠이 아니다 */
  const isPlain = (got: Picked): boolean => got.kind !== "but" || got.elsewhere || isBad(got.quote.replace(/^[^,.]*?(?:다|라|으|하|되)면(?:은)?[\s,]+/, ""));
  /** slugs — 이 말이 닿았을 수 있는 제품들, astray — 이름을 알아보지 못한 제품의 자리다, sure — '단점' 칸에 적혔다 */
  const hint = (slugs: readonly string[], text: string, { wide = false, astray = false, sure = false } = {}) => {
    const to = new Set(slugs);
    // 누구 이야기인지 모르는 글은 나쁜 말로 끝날 때만 적는다 — '책상이 복잡할 때 … 만족도가 큽니다'
    if ((to.size === 0 || astray) && (sure || !endsWell(text) || turnsBack(text))) to.add(wide ? ANYONE : SOMEONE);
    for (const slug of to) {
      const known = near.get(slug) ?? new Set<string>();
      for (const id of facetsIn(text)) known.add(id);
      known.add(traceOf(text));
      near.set(slug, known);
    }
  };
  const alsoIn = (text: string, slug: string): readonly string[] => [...new Set(who.find(text).map((h) => h.slug))].filter((s) => s !== slug);
  const at: Place = { head: { level: 0, ...NOBODY }, headLabel: null, productLevel: 0, item: null, listed: null, itemLabel: null, before: null };

  /** 이 말이 정말 그 제품의 흠인가. fresh — 이 문장에서 처음 불린 제품이다, many — 여럿이 같이 불렸다 */
  const isAbout = (slug: string, got: Picked, fresh: boolean, many: boolean): boolean => {
    // '이 제품은 설치비가 별도이고, L50 은 …' — 모르는 제품이 섞인 말
    if (who.strange(got.quote, slug)) return false;
    // '견본 V7 을 살펴보세요' 는 권하는 말이다
    if (got.kind === "check" && /(?:살펴|비교해)\s*보세요/.test(got.quote) && who.find(got.quote).length > 0) return false;
    if (who.against(got.quote, slug)) return fresh ? false : !/에\s*비(?:해|하면)[^.]*(?:떨어|약|부족|낮|아쉽|불편)/.test(got.quote);
    const called = who.find(got.quote).find((h) => h.slug === slug);
    if (!called) return true;
    // '…라면 이 제품이 더 잘 맞아요' 는 이 제품의 흠이 아니다
    if (got.elsewhere || BETTER.test(got.quote.slice(called.end))) return false;
    // '(견본 X26 은 싸지만) 초기 불량이 있었고, 견본 X5 는 …' — 앞 절은 덜어 낸 쪽의 이야기다
    if (many && got.cut && called.start > 14) return false;
    // '가격이 더 높고, 견본 V7 은 …' — 흠을 말한 뒤에야 불린 제품은 그 흠의 주인이 아니다
    return !((fresh || many) && got.kind === "but" && badAt(got.quote.slice(0, called.start)) >= 0);
  };

  /** 한 덩이의 글을 문장마다 보고, 다 읽었을 때 누구 이야기였는지 돌려준다 */
  const take = (text: string, owner: Owner, label: Label | null): Owner => {
    let { slug: now, lost } = owner;
    /** 모두의 이야기라고 밝힌 자리인가 */
    const open = owner === at.head && at.head.general === true;
    for (const sentence of sentencesOf(text)) {
      const mine = who.subjects(sentence, now);
      const called = only(mine);
      const one = called && who.aside(sentence, called) ? null : called;
      const many = mine.length > 0 && !called;
      if (one) {
        now = one;
        lost = false;
      } else if (!many && who.strange(sentence, now)) {
        // 모르는 제품 이야기로 넘어갔다 — 아는 이름이 다시 나올 때까지 버린다
        now = null;
        lost = true;
      }
      const got = pick(sentence, label);
      const bad = isBad(sentence);
      const gave = bad ? null : yielded(sentence);
      // '다만 공식 판매가가 149만 원이라 …' 처럼 '다만' 으로 연 말과 '단점' 칸에 적힌 말은 무엇에 대한 말이든 적는다
      if (got?.kind === "but" || ((bad || gave) && !isNoise(sentence)) || turnsBack(sentence) || label === "flaw") {
        const to = [...who.find(sentence).map((h) => h.slug), ...(now && !lost ? [now] : []), ...(now === owner.slug || lost ? (owner.also ?? []) : [])];
        hint(to, got?.quote ?? gave ?? sentence, {
          wide: !lost && isWide(sentence) && (open || who.aboutEvery(sentence) || who.aboutAll(sentence) || ADVISES.test(sentence)),
          astray: lost,
          sure: label === "flaw",
        });
      }
      if (got && !lost && !(who.aboutBoth(got.quote) && !one)) {
        const every = !many && who.aboutEvery(got.quote);
        // 괄호 안에서만 불린 제품은 이야기의 주인이 아니다
        const entity = every ? null : many ? only(who.subjects(got.quote.replace(/\([^)]*\)/g, " "))) : now;
        const fair = got.bare && got.kind === "but" && entity ? false : entity ? isAbout(entity, got, one !== null && one !== owner.slug, many) : isWide(got.quote) && isPlain(got) && (every || (who.find(sentence).length === 0 && (got.kind === "check" || who.aboutAll(got.quote))));
        if (fair) notes.push({ entity, kind: got.kind, topic: topicOf(got.quote), quote: got.quote, cut: got.cut, weight: got.weight });
      }
      // 여럿을 함께 말한 다음 문장은 누구 이야기인지 모른다 — 그 제품의 자리였으면 그 제품으로 돌아간다
      if (many || (one && one !== owner.slug && who.beside(sentence, one))) ({ slug: now, lost } = owner.slug ? owner : LOST);
    }
    return { slug: now, lost };
  };

  /** '견본 R10 의 단점' 처럼 이름 뒤에 붙은 갈래 */
  const labelAfter = (text: string, slug: string): Label | null => {
    const last = who.find(text).findLast((h) => h.slug === slug);
    return last ? labelOf(text.slice(last.end).replace(/^\s*(?:의|은|는|[-–—,:])?\s*/, "")) : null;
  };

  const readHeading = ({ level, text, bullet }: Heading) => {
    at.item = null;
    at.listed = null;
    at.itemLabel = null;
    const label = labelOf(text);
    const general = GENERAL_HEAD.test(text) && !HEAD_WORD.test(text);
    at.headLabel = label;
    if (label) {
      // '단점' 은 바로 위 제품의 것, '구매 전 체크포인트' 는 모두의 것이다. 제품과 같은 높이에 한 번만 나온 '참고할 점' 도 모두의 것이다
      const wide = /구매|고(?:르|를)|선택|팁/.test(text) || (level === at.head.level && (label === "check" || !repeats(text)));
      if (wide || level < at.head.level) at.head = { level, ...NOBODY, general: true };
      return;
    }
    // '애플 맥북 에어 (M2 또는 M3)' — 괄호 안은 다른 이름과 겹치기도 한다
    const slug = who.titled(text) ?? who.titled(text.replace(/\([^)]*\)/g, " "));
    if (slug) {
      at.productLevel = level;
      at.head = { level, slug, lost: false, also: alsoIn(text, slug), ...(bullet !== undefined && { bullet }) };
      at.headLabel = labelAfter(text, slug);
      return;
    }
    if (general) {
      at.head = { level, ...NOBODY, general: true };
      return;
    }
    const other = who.find(text).length > 0 || who.strange(text, null);
    // '장점' 처럼 제품마다 되풀이되는 제목은 주인을 바꾸지 않는다. '삼성전자 — 깔끔한 디자인' 은 모르는 제품이다
    if (isAspect(text) && !(level <= at.productLevel && (other || who.branded(text)))) return;
    const lost = level === at.productLevel || other;
    if (lost || level <= at.head.level || at.head.level === 0) at.head = { level, slug: null, lost, also: alsoIn(text, "") };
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
      // 이름 칸이 있는데 하나도 못 알아본 표는 누구 이야기인지 모른다
      else if (!above && nameAt < 0 && !heads.some((h) => NAME_HEAD.test(h))) take(cell, at.item ?? at.head, label);
      else if (isBad(cell) && !isNoise(cell)) hint([], cell);
    }
  };

  /** 글이 제품 하나로 시작하면 그 제품 — 'A 또는 B' 로 시작하면 아니다 */
  const opensWith = (text: string, within: number): string | null => {
    const hits = who.subjects(text);
    const first = hits[0];
    if (!first || first.start > within) return null;
    return hits.some((h) => h.slug !== first.slug && h.start <= first.end + 14) ? null : first.slug;
  };

  const readLine = ({ depth, bullet, text, gap }: Line, previous: string | null) => {
    if (gap && !bullet && at.head.bullet !== undefined && depth <= at.head.bullet) {
      at.head = { level: at.head.level, ...NOBODY };
      at.headLabel = null;
    }
    if (at.item && (depth < at.item.depth || (depth === at.item.depth && (bullet || !at.item.open)))) at.item = null;
    if (at.listed !== null && depth < at.listed) at.listed = null;
    if (at.itemLabel && (depth < at.itemLabel.depth || (depth === at.itemLabel.depth && !at.itemLabel.own))) at.itemLabel = null;
    const own = (slug: string, open: boolean, name: string): Item => {
      if (bullet) at.listed = depth;
      at.itemLabel = null;
      return (at.item = { depth, slug, lost: false, open, also: alsoIn(name, slug) });
    };

    const bare = labelOf(text.replace(/\s*[:：]$/, ""));
    if (bare) {
      at.itemLabel = { depth, kind: bare, own: !bullet };
      // '구매 전 체크포인트' 부터는 모두의 이야기다
      if (!bullet && (bare === "check" || /구매|고(?:르|를)|선택/.test(text))) {
        at.item = null;
        at.head = { level: at.head.level, ...NOBODY, general: true };
      }
      return;
    }
    if (isTitle(text) && !pairOf(text) && who.find(text).length === 0 && !isAspect(text)) {
      const general = GENERAL_HEAD.test(text);
      at.itemLabel = null;
      if (general && !bullet) {
        at.item = null;
        at.head = { level: at.head.level, ...NOBODY, general: true };
      } else if ((at.item?.depth === depth && at.item.open) || (bullet && at.listed === depth)) {
        at.item = { depth, ...LOST, open: !bullet };
      }
      return;
    }

    const { item, head } = at;
    const base: Owner = item && (depth > item.depth || !bullet) ? item : head;
    const label = at.itemLabel?.kind ?? at.headLabel;
    /** 제품이 늘어선 자리의 줄인가 */
    const among = item?.depth === depth || (bullet && at.listed === depth);
    const pair = pairOf(text);
    let body = text;
    if (pair) {
      // '아쉬운 점: …' 은 바로 앞 제품 이야기다. '구매 시 참고할 점: …' 은 모두의 이야기다
      const kind = labelOf(pair.front);
      if (kind) {
        take(pair.rest, /구매|고(?:르|를)|선택/.test(pair.front) ? NOBODY : (item ?? base), kind);
        return;
      }
      const slug = who.titled(pair.front);
      if (slug) {
        take(pair.rest, own(slug, !bullet, pair.front), labelAfter(pair.front, slug) ?? at.headLabel);
        return;
      }
      if (!isAspect(pair.front)) {
        // '가성비 우선: 견본 V7 — …'
        const after = opensWith(pair.rest, 12);
        if (after) {
          take(pair.rest, own(after, !bullet, ""), at.headLabel);
          return;
        }
        const condition = CONDITION.test(pair.front.replace(/\([^)]*\)/g, "").replace(/[)”’"'\s]+$/, ""));
        // 제품이 늘어선 자리의 낯선 줄머리는 이름을 못 알아본 제품이다 — 그 아래 줄까지 버린다
        if (who.find(pair.front).length > 0 || who.strange(pair.front, base.slug) || (among && !condition)) {
          at.item = { depth, ...LOST, open: !bullet };
          // 아는 이름을 다시 부르는 문장부터는 읽는다
          take(pair.rest, LOST, at.headLabel);
          return;
        }
        if (condition) body = pair.rest;
      } else if (pair.front.split(/\/|·|&|및/).every((f) => HEAD_WORD.test(f.trim()))) body = pair.rest;
    }

    const hits = who.subjects(body, base.slug);
    const lone = only(hits);
    const start = hits[0]?.start ?? 0;
    // '드리미 L50s Pro Ultra' 처럼 이름만 있는 줄은 아래 줄들의 주인이다
    if (lone && body.length <= 80 && !/[.!?]$/.test(body) && !isClause(body)) {
      own(lone, true, body);
      return;
    }
    if (lone && bullet && start <= 2) own(lone, false, "");
    // '견본 V7 / V9 (국내 판매가 8만 원대)' — 여럿이 나란히 적힌 줄 아래는 이들 가운데 누군가의 이야기다
    else if (hits.length > 1 && !lone && start <= 12 && body.length <= 100 && !isClause(body)) {
      if (bullet) at.listed = depth;
      at.itemLabel = null;
      at.item = { depth, ...LOST, open: !bullet, also: alsoIn(body, "") };
    }
    // 제품이 늘어선 자리의 낯선 글머리 — 그 아래 줄은 누구 이야기인지 모른다
    else if (bullet && at.listed === depth) at.item = { depth, ...LOST, open: false };

    const carried = previous !== null && !base.slug && !base.lost && turnsBack(body);
    const owner: Owner = lone && start <= 12 ? { slug: lone, lost: false } : carried ? { slug: previous, lost: false } : base;
    const end = take(body, owner, label);
    if (!bullet && !end.lost && (lone || carried)) at.before = end.slug;
  };

  for (const block of blocks) {
    const previous = at.before;
    at.before = null;
    if (block.kind === "heading") readHeading(block);
    else if (block.kind === "row") readRow(block);
    else readLine(block, previous);
  }
  const read = new Set(who.find(plain(answer.response_text)).map((h) => h.slug));
  const named = [...new Set(answer.entities.map((e) => e.slug))];
  return { named, unread: named.filter((slug) => !read.has(slug)), notes, near: Object.fromEntries([...near].map(([slug, ids]) => [slug, [...ids].sort()])) };
};

/** '줄머리: 글' 로 가른다 */
const pairOf = (text: string): { front: string; rest: string } | null => {
  const m = /^([^:：\n]{1,60}?)\s*[:：]\s+(.+)$/s.exec(text) ?? /^([^:：\n]{1,24}?)[:：](\D.+)$/s.exec(text);
  return m ? { front: m[1]!, rest: m[2]! } : null;
};

/** 갈래를 부르는 줄머리와 제목을 가린다 — 답 안에서 되풀이되면 갈래다. 제품 이름은 한 번 나온다 */
const frontsOf = (blocks: readonly Block[]): { isAspect: (front: string) => boolean; repeats: (front: string) => boolean } => {
  const times = new Map<string, number>();
  for (const b of blocks) {
    const front = b.kind === "heading" ? b.text : b.kind === "line" ? (pairOf(b.text)?.front ?? b.text) : undefined;
    if (front && front.length <= 60) times.set(front, (times.get(front) ?? 0) + 1);
  }
  const repeats = (front: string) => (times.get(front) ?? 0) > 1;
  return { repeats, isAspect: (front) => HEAD_WORD.test(front) || ASPECT.test(front) || repeats(front) };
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
      ["flaw", "note", "check"].includes(labelOf(heads[i] ?? "") ?? "") ? 0 : list.filter((r) => nameIn(r.cells[i] ?? "")).length,
    );
    const most = Math.max(...counts);
    out.set(table, { above: null, nameAt: most > 0 ? counts.indexOf(most) : -1 });
  }
  return out;
};
