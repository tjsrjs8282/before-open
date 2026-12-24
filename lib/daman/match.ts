// 글 속의 제품 이름을 GenRank.com 이 적어 준 이름과 짝짓는다.
// 띄어쓰기 · 괄호 · 대소문자가 답마다 달라서 글자만 남겨 견주고, 자리는 원래 글의 자리로 돌려준다.

import type { NamedEntity } from "../genrank/types.ts";

export interface Hit {
  slug: string;
  start: number;
  end: number;
}

interface Folded {
  text: string;
  /** 접은 글자마다 원래 글의 자리 */
  at: number[];
}

/** 같은 브랜드를 다르게 적는 꼴 — 답과 이름 양쪽에서 앞의 것으로 바꿔 견준다 */
const BRANDS: readonly (readonly string[])[] = [
  ["드리미", "dreame"], ["로보락", "roborock"], ["에코백스", "ecovacs", "에코벡스"], ["나르왈", "narwal"], ["모바", "mova"], ["샤오미", "xiaomi"],
  ["다이슨", "dyson"], ["삼성", "samsung", "삼성전자"], ["lg", "엘지전자", "엘지", "lg전자"], ["필립스", "philips"], ["샤크", "shark"], ["닌자", "ninja"],
  ["소니", "sony"], ["애플", "apple"], ["보스", "bose"], ["젠하이저", "sennheiser"], ["앤커", "anker"], ["사운드코어", "soundcore"], ["벨킨", "belkin"], ["마샬", "marshall"],
  ["로지텍", "logitech"], ["레이저", "razer"], ["키크론", "keychron"], ["커세어", "corsair"], ["스틸시리즈", "steelseries"], ["하이퍼엑스", "hyperx"],
  ["레노버", "lenovo"], ["에이수스", "asus", "아수스"], ["에이서", "acer"], ["벤큐", "benq"], ["뷰소닉", "viewsonic"], ["엡손", "epson"], ["엑스지미", "xgimi"],
  ["캐논", "canon"], ["니콘", "nikon"], ["후지필름", "fujifilm"], ["고프로", "gopro"], ["인스타360", "insta360"], ["브라더", "brother"],
  ["티피링크", "tp-link", "tplink"], ["넷기어", "netgear"], ["아이피타임", "iptime"], ["가민", "garmin"], ["어메이즈핏", "amazfit"], ["샌디스크", "sandisk"], ["시게이트", "seagate"], ["킨들", "kindle"],
  ["드롱기", "delonghi", "de'longhi"], ["브레빌", "breville"], ["네스프레소", "nespresso"], ["테팔", "tefal"], ["코웨이", "coway"], ["위닉스", "winix"], ["발뮤다", "balmuda"], ["보네이도", "vornado"],
  ["보쉬", "bosch"], ["마끼다", "makita", "마키타"], ["디월트", "dewalt"], ["밀워키", "milwaukee"], ["콜맨", "coleman"], ["웨버", "weber"], ["스탠리", "stanley"], ["써모스", "thermos"],
  ["시디즈", "sidiz"], ["템퍼", "tempur"], ["지누스", "zinus"], ["휘슬러", "fissler"], ["허먼밀러", "herman miller"],
];
const CALLED = new Map(BRANDS.flatMap(([main, ...others]) => others.map((o) => [o, main!] as const)));
const escaped = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const OTHER_NAME = new RegExp([...CALLED.keys()].sort((x, y) => y.length - x.length).map((w) => (/^[a-z]/.test(w) ? `(?<![a-z])${escaped(w)}(?![a-z])` : escaped(w))).join("|"), "gi");

/** 글자만 남긴 꼴 — 이름끼리 견줄 때 */
export const foldText = (raw: string): string => fold(raw).text;

const fold = (raw: string): Folded => {
  const calls = new Map([...raw.matchAll(OTHER_NAME)].map((m) => [m.index, m[0]] as const));
  let text = "";
  const at: number[] = [];
  for (let i = 0; i < raw.length; i++) {
    const called = calls.get(i);
    if (called) {
      const main = CALLED.get(called.toLowerCase())!;
      const end = i + called.length - 1;
      for (let k = 0; k < main.length; k++) {
        text += main[k];
        at.push(k === main.length - 1 ? end : i);
      }
      i = end;
      continue;
    }
    const c = raw[i]!.toLowerCase();
    if (!/[0-9a-z가-힣+]/.test(c)) continue;
    text += c;
    at.push(i);
  }
  return { text, at };
};

const patternsOf = (name: string): string[] => {
  const all = new Set<string>();
  const add = (s: string) => {
    const f = foldText(s);
    if (f.length >= 3) all.add(f);
  };
  const bare = name.replace(/\([^)]*\)/g, " ").trim();
  add(name);
  add(bare);
  // 모델 이름만 남긴 꼴(브랜드를 뺀 것) — 숫자가 들어 있고 넉 자는 넘어야 다른 말과 헷갈리지 않는다
  const words = bare.split(/\s+/);
  if (words.length >= 2) {
    const model = foldText(words.slice(1).join(" "));
    if (model.length >= 4 && /\d/.test(model) && /[a-z가-힣]/.test(model)) all.add(model);
  }
  return [...all];
};

/** 이름 바로 뒤에 붙어 다른 제품으로 만드는 말 — 'S10' 과 'S10 Ultra' 는 다른 물건이다 */
const VARIANT = /^\s*(?:(?:pro|max[a-z]?|ultra|plus|mini|lite|air|se|neo|slim)(?![a-z])|\+|프로|맥스|울트라|플러스|미니|라이트|네오|슬림)/i;

export interface Matcher {
  find(text: string): Hit[];
}

export const createMatcher = (entities: readonly NamedEntity[]): Matcher => {
  const patterns = entities
    .flatMap((e) => patternsOf(e.name).map((p) => ({ slug: e.slug, p })))
    .sort((a, b) => b.p.length - a.p.length || a.slug.localeCompare(b.slug));

  return {
    find: (raw) => {
      const folded = fold(raw);
      const hits: Hit[] = [];
      const taken = new Uint8Array(raw.length);
      for (const { slug, p } of patterns) {
        for (let from = folded.text.indexOf(p); from !== -1; from = folded.text.indexOf(p, from + 1)) {
          const start = folded.at[from]!;
          const end = folded.at[from + p.length - 1]! + 1;
          // S10 이 S100 · S10S · XS10 · S10 Ultra 안에서 걸리지 않게 앞뒤를 본다
          if (/\d/.test(p[0]!) && /\d/.test(folded.text[from - 1] ?? "")) continue;
          if (/\d/.test(p[p.length - 1]!) && /[\d+]/.test(folded.text[from + p.length] ?? "")) continue;
          if (/[a-z0-9]/.test(p[0]!) && /[a-z0-9]/i.test(raw[start - 1] ?? "")) continue;
          if (/[a-z0-9]/.test(p[p.length - 1]!) && /[a-z0-9]/i.test(raw[end] ?? "")) continue;
          if (taken.subarray(start, end).some(Boolean)) continue;
          taken.fill(1, start, end);
          if (!VARIANT.test(raw.slice(end))) hits.push({ slug, start, end });
        }
      }
      return hits.sort((a, b) => a.start - b.start);
    },
  };
};
