// 글 속에서 누구 이야기인지 가린다. 브랜드에 하지 않은 말을 붙이지 않는 것이 이 파일의 일이다.

import type { NamedEntity } from "../genrank/types.ts";
import { createMatcher, foldText, type Hit } from "./match.ts";

/** 이름 뒤에 이 말이 오면 견주는 상대다 — '…보다 무겁습니다' */
const VERSUS = /^\s*(?:\([^)]*\)\s*)?(?:보다|에\s*비(?:해|하면|하여|교)|대비|만큼|처럼|(?:와|과|랑|이랑)\s*(?:비교|견주|달리|비슷|같은|마찬가지|비등))/;

/** 모델 이름처럼 생긴 말 — S9 · V15 · WH-1000XM6. 규격과 부품 이름은 아니다 */
const MODEL = /(?<![A-Za-z0-9-])[A-Za-z]{1,8}-?\d{1,5}[A-Za-z0-9+]*/g;
const SPEC = /^(?:ipx?|usb|hdmi|l?p?ddr|gddr|wi-?fi|bt|hepa|[hem]|i(?=[3579]$)|uhd|rtx|gtx|rx|pd|hdr|pm|cri|qc|ufs|sd|aa|ces|top|ldac|os|ios|cat)-?\d/i;

/** 제품을 가리지 않는 말인지 — 주어가 없으면 누구 이야기인지 모른다 */
const CLASS = /제품|모델|기종|방식|타입|종류|대부분|일반적으로|보통|대체로|대개|[가-힣]형(?=[은는이가의\s])|저가|고가|보급형/;
const THIS_ONE = /(?:^|\s)(?:이|그|저|해당|위|본)\s*(?:제품|모델|기종|녀석|친구)/;

/** 모두 같은 제품이면 그 제품 */
export const only = (hits: readonly Hit[]): string | null => {
  const all = new Set(hits.map((h) => h.slug));
  return all.size === 1 ? hits[0]!.slug : null;
};

export interface Who {
  /** 글에 적힌 제품 모두 — 견주는 상대까지 */
  find(text: string): Hit[];
  /** 이야기의 주인이 될 수 있는 제품 — 견주는 상대와, 지금 제품의 브랜드만 부른 것은 뺀다 */
  subjects(text: string, now?: string | null): Hit[];
  /** 주인이 하나로 또렷하면 그 제품 */
  one(text: string): string | null;
  /** 우리가 모르는 제품을 말하고 있나 — 지금 제품의 이름에 없는 모델 이름이 보인다 */
  strange(text: string, now: string | null): boolean;
  /** 물건 전체를 두고 하는 말인가 — '로봇 청소기는 …' · '저가 제품은 …' */
  aboutAll(text: string): boolean;
}

/** goods — 이 답이 다루는 물건의 이름 */
export const createWho = (entities: readonly NamedEntity[], goods: string): Who => {
  const { find } = createMatcher(entities);
  const names = new Map(entities.map((e) => [e.slug, foldText(e.name)]));
  const inName = (now: string | null, part: string): boolean => now !== null && (names.get(now) ?? "").includes(part);

  const subjects: Who["subjects"] = (text, now = null) =>
    find(text).filter((h) => {
      if (VERSUS.test(text.slice(h.end))) return false;
      const name = names.get(h.slug) ?? "";
      return h.slug === now || /\d/.test(name) || !inName(now, name);
    });

  const kind = foldText(goods);
  const kindWords = kind.length >= 5 ? [kind, kind.slice(-3)] : kind.length >= 2 ? [kind] : [];

  return {
    find,
    subjects,
    one: (text) => only(subjects(text)),
    strange: (text, now) => {
      const hits = find(text);
      return [...text.matchAll(MODEL)].some(({ 0: word, index }) => {
        if (SPEC.test(word) || VERSUS.test(text.slice(index + word.length))) return false;
        return !hits.some((h) => index >= h.start && index < h.end) && !inName(now, foldText(word));
      });
    },
    aboutAll: (text) => !THIS_ONE.test(text) && (CLASS.test(text) || kindWords.some((w) => foldText(text).includes(w))),
  };
};
