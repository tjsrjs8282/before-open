// 글 속에서 누구 이야기인지 가린다. 브랜드에 하지 않은 말을 붙이지 않는 것이 이 파일의 일이다.

import type { NamedEntity } from "../genrank/types.ts";
import { brandsIn, createMatcher, foldText, type Hit } from "./match.ts";

/** 이름 뒤에 이 말이 오면 견주는 상대다 — '…보다 무겁습니다'. 'A처럼 조작이 쉬운 제품은' 의 A 는 상대가 아니라 보기다 */
const VERSUS = /^\s*(?:\([^)]*\)\s*)?(?:급\s*|등\s*)?(?:보다|에\s*비(?:해|하면|하여|교)|대비|만큼|처럼(?![^.]{0,60}(?:제품|모델|기종))|(?:와|과|랑|이랑)\s*(?:비교|견주|달리|비슷|같은|마찬가지|비등|의\s*차이)|같은[^.]{0,30}(?:아니|아닙)|의\s[^,.]{1,14}보다)/;

/** '교보문고 같은 국내 서점' — 번호 없는 이름은 보기로 든 것이고, '견본 V7 같은 제품이 무난합니다' 는 권한 것이다 */
const SUCH_AS = /^\s*같은\s/;

/** 모델 이름처럼 생긴 말 — S9 · V15 · WH-1000XM6. 규격과 부품 이름은 아니다 */
const MODEL = /(?<![A-Za-z0-9-])[A-Za-z]{1,8}-?\d{1,5}[A-Za-z0-9+]*/g;
const SPEC =
  /^(?:ipx?|usb|hdmi|l?p?ddr|gddr|wi-?fi|bt|hepa|[hem]|i(?=[3579]$)|uhd|rtx|gtx|rx|pd|hdr|pm|cri|qc|ufs|sd|aa|ces|top|ldac|os|ios|cat|wpa|mp|gen|dp|nm|kf|kc|iso|sus|lv)-?\d|^(?:a[3-6]|b[45]|m\d|p3|e\d{2}|x\d)$|^(?:ax|be|ac)\d{3,5}$/i;

/** '노트에어6C가' · '버즈4는' — 한글 이름에 번호가 붙은 것이 주어다 */
const KOREAN_MODEL = /(?<![가-힣A-Za-z0-9])(?!와이파이|블루투스|안드로이드|윈도|버전|단계|모드|등급|세대|최대|최소|약|총|각|매|제|상위|하루|한|두|용량)([가-힣]{2,8}\s?\d{1,4}[A-Za-z]{0,3})(?:은|는|이|가|도)(?=[\s,])/g;
/** 'EOS RP는 …' — 영문 이름이 주어다. 'ANC는' · 'USB-C는' · 'Wi-Fi 7은' 같은 규격 이름은 아니다 */
const LATIN_TOPIC = /(?:^|[\s,])((?!Wi-?Fi|USB|HDMI|Bluetooth|Android|Windows|Google|Type|PD\s|AI\s|PC\s|TV\s|OS\s|PDF)[A-Z][A-Za-z0-9.+-]*(?:\s[A-Za-z0-9.+-]+){0,4})(?:은|는)(?=[\s,])/g;
/** '18V는 …' · '27인치 FHD는 …' — 규격으로 부른 다른 제품들이다 */
const SPEC_TOPIC = /^(\d+(?:\.\d+)?\s?(?:V|인치|형|L|리터|W|단|인용))급?(?:\s(?:FHD|QHD|UHD|4K|모델|제품|화면|모니터|용량|배터리|기종))?(?:은|는)(?=[\s,])/;
/** '견본 MX BOARD 3.0S 같은 알루미늄 제품은 …' — 이 답이 권하지 않은 이름을 보기로 들었다 */
const UNKNOWN_LIKE = /([A-Z][A-Za-z0-9.+-]*(?:\s[A-Za-z0-9.+-]+){0,4})\s*같은\s[^,.]{0,24}(?:제품|모델|기종)(?:은|는|이|가)(?=[\s,])/g;
/** 이름이 아닌 영문 — 규격과 기기 이름 */
const COMMON_LATIN = /^(?:Wi|Fi|Type|Full|Bluetooth|Android|Windows|Mac|Thunderbolt|Gen|Max|Pro|Mini|Lumen|Lumens|Mode|Netflix|Youtube|Google|Mbps|Gbps|Fast|Ethernet|Hub|Slot|Speed|Mesh|Tilt|Pivot|Dolby|Atmos|Lite|Ti)$/;
/** 이름의 맨 앞에 놓이기도 하지만 이름이 아닌 말 */
const COMMON_FIRST =
  /^(?:무선|유선|스마트|미니|가정용|휴대용|사무용|업무용|캠핑용|프리미엄|국산|정품|신형|구형|최신|대용량|소형|대형|접이식|일체형|분리형|전동|충전식|수동|자동|메모리폼|라텍스|스텐|스테인리스|세라믹|통5중|통3중|인덕션|알루미늄|원목|노트북|키보드|마우스|모니터|이어폰|헤드폰|스피커|보조배터리|프린터|복합기|카메라|드론|액션캠|텀블러|냄비|칼|식칼|비데|샤워기|필터|도어락|베개|토퍼|매트리스|의자|제습기|공기청정기|선풍기|서큘레이터|에어프라이어|커피머신|청소기|로봇청소기|무선청소기|음식물처리기|프로젝터|빔프로젝터|공유기|증폭기|그릴|화로대|그리들|무드등|조명|수납장|식물재배기|외장하드|사운드바|스마트워치|스마트밴드|스마트폰|전자책|리더기|태블릿|저소음|고속|초경량|경량|가벼운|경추|기능성|호텔|국내|해외|중국산|일반|기본|올스텐|바스켓|오븐형|게이밍|기계식|멤브레인|무타공|푸시풀|디지털|독립스프링|스프링|하이브리드|침대|거실|주방|냉장고|틈새|슬라이딩|이동식|탁상용|터치|수유등|간접|단열|보온|보냉|잉크젯|무한잉크|컬러|흑백|메시|와이파이|유무선|외장|휴대|방수|블루투스|오픈형|커널형|노이즈|전문가용|입문용|초보자용|어린이|교육용|미러리스|콤팩트|컴팩트|올인원|인버터|저전력|원룸|원룸용|차량용|멀티|초고속|맥세이프)/;
const PARTICLES = /(?:이라면|라면|에서는|에서|까지|부터|보다|처럼|만큼|으로|로|은|는|이|가|을|를|의|도|와|과|에)$/;
const isName = (words: string): boolean => /\s/.test(words) || /[a-z]{2}/.test(words);
/** 이 제품이 아니라 남의 제품들을 두고 하는 말 */
const OTHERS = /(?:외산|타사|경쟁사?|해외|중국|국내|대기업|중소기업|다른)\s*(?:유명\s*)?(?:브랜드|제품|업체|모델)(?:들)?(?:\s*\([^)]*\))?(?:은|는|이|가)(?=[\s,])/;

/** 제품을 가리지 않는 말인지 — 주어가 없으면 누구 이야기인지 모른다 */
const CLASS = /(?:제품|모델|기종|방식|타입|종류|브랜드|버전)들?(?:은|는|이|가|도|중에는|의\s*경우|에서는|이라도)(?=[\s,])|대부분|일반적으로|대체로|대개|보통(?:은|의)?\s(?!\()|[가-힣]형(?:은|는|이|가|도|의\s*경우)(?=[\s,])/;
const NOT_A = /\S+(?:은|는|이|가)\s*(?:아니|아닙|아닌)\S*/g;
const THIS_ONE = /(?:^|\s)(?:이|그|저|해당|위|본)\s*(?:제품|모델|기종|녀석|친구|구성)/;
/** 한 제품이 아니라 모두를 두고 하는 말 */
const EVERY = /(?:제품|모델|브랜드|기종|업체|회사)(?:마다|별로?(?=[\s은는])|에\s*따라)|(?:대부분의|모든|일반(?:적인)?|요즘)\s*(?:제품|모델|기종)|제품[”’"']?(?:은|이)\s*없|제품(?:은|을)\s*(?:피하|거르|고르지|사지)|(?:제품|모델|기종|브랜드)(?:과|와)\s*(?:관계|상관)\s*없이|^(?:구매|주문|설치|결제|사용)\s*전에는|(?:저렴한|값싼|저가(?:형)?|고가(?:형)?|보급형)\s*(?:제품|모델)은|한\s*대만\s*(?:두|보관)|일부\s*(?:제품|모델|기종)은|어떤\s*\S+도\s|(?:없는|있는|않는|하는|되는|된|큰|작은|높은|낮은|비싼|얇은|두꺼운|무거운|가벼운|긴|짧은)\s(?:제품|모델|기종)은\s/;
/** 앞에서 말한 여럿을 한꺼번에 — 누구누구인지 적혀 있지 않다 */
const BOTH = /(?:^|\s)(?:두|세|네|위|이)\s*(?:제품|모델|기종)(?:은|는|이|가|\s*모두)|(?:둘|셋|모두)\s*다(?=\s)|(?:^|\s)(?:둘|셋|양쪽)\s*(?:은|는|모두)/;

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
  /** 제목과 줄머리에 적힌 제품 — '예산이 적을 때 (견본 V7 등)' 처럼 괄호 안에만 있어도 받는다 */
  titled(text: string): string | null;
  /** 주인이 하나로 또렷하면 그 제품 */
  one(text: string): string | null;
  /** 이 제품이 견주는 상대로만 불렸나 — '접근성이 위닉스에 비해 떨어진다' */
  against(text: string, slug: string): boolean;
  /** 우리가 모르는 제품을 말하고 있나 — 지금 제품의 이름에 없는 모델 이름이나, 다른 브랜드가 주어다 */
  strange(text: string, now: string | null): boolean;
  /** 괄호 안에서만 불렸고 정작 주어는 모르는 제품인가 — '견본 V3 는 저렴합니다(견본 V7 의 느린 버전)' */
  aside(text: string, slug: string): boolean;
  /** 브랜드 이름이 적혀 있나 */
  branded(text: string): boolean;
  /** 어느 제품이든 이름이 하나라도 적혀 있나 — 아는 이름 · 브랜드 · 모델 번호 · 낯선 영문 이름 */
  anyName(text: string): boolean;
  /** 이 제품 말고 다른 브랜드도 불렀나 — '가성비는 위닉스, 편의 기능은 LG예요' */
  beside(text: string, slug: string): boolean;
  /** 물건 전체를 두고 하는 말인가 — '로봇 청소기는 …' · '저가 제품은 …' */
  aboutAll(text: string): boolean;
  /** 어느 자리에 적혀 있든 모두의 이야기인가 — '코팅 수명은 제품마다 다르니' */
  aboutEvery(text: string): boolean;
  /** 여럿을 묶어 하는 말인가 — '둘 다 무겁습니다' */
  aboutBoth(text: string): boolean;
}

const PARTICLE = /(?:은|는|이|가|도)$/;
/** 이름의 한 조각으로 볼 만한 낱말 */
const nameLike = (word: string): boolean => /\d/.test(word) || /^[A-Za-z][A-Za-z0-9+.()-]*$/.test(word) || (word.length >= 1 && foldText(word) !== word.toLowerCase().replace(/[^0-9a-z가-힣]/g, "")) || brandsIn(word).length > 0;

/** '…라면 가민이 낫다' — 다른 것을 권하느라 부른 이름이다. 이야기의 주인은 그대로다 */
const instead = (text: string, at: number): boolean =>
  /면(?:은)?[\s,][^.]*$/.test(text.slice(0, at)) && /^[^,.]{2,40}?(?:낫|나을|나은|더\s|추천|권[하해]|맞|적합|유리|고려|후보|쪽)(?![^.]{0,12}지만)/.test(text.slice(at));
/** '(샤오미 미박스, Fire TV 등)' — 보기로 든 이름 */
const example = (text: string, h: Hit): boolean => {
  const open = text.lastIndexOf("(", h.start);
  const close = text.indexOf(")", h.end);
  return open >= 0 && close >= 0 && text.indexOf(")", open) === close && /등|예[:：\s]|예를/.test(text.slice(open, close));
};

/** goods — 이 답이 다루는 물건을 부르는 말들, pool — 같은 질문의 다른 답에 나온 이름들 */
export const createWho = (entities: readonly NamedEntity[], goods: readonly string[], pool: readonly NamedEntity[] = []): Who => {
  const { find } = createMatcher(entities);
  const mine = new Set(entities.map((e) => foldText(e.name)));
  const outside = createMatcher(pool.filter((e) => !mine.has(foldText(e.name))));
  const names = new Map(entities.map((e) => [e.slug, foldText(e.name)]));
  const inName = (now: string | null, part: string): boolean => now !== null && (names.get(now) ?? "").includes(part);

  const subjects: Who["subjects"] = (text, now = null) =>
    find(text).filter((h) => {
      if (VERSUS.test(text.slice(h.end)) || example(text, h)) return false;
      const name = names.get(h.slug) ?? "";
      if (SUCH_AS.test(text.slice(h.end)) && !/\d/.test(name)) return false;
      return h.slug === now || /\d/.test(name) || !inName(now, name);
    });

  /** '픽셀 10a는 …' — 이름으로 시작해 조사로 끝나는 덩이가 있는데 그 이름을 우리가 모른다 */
  const foreign = (text: string, now: string | null, hits: readonly Hit[]): boolean => {
    // '아이폰은 지원하지 않습니다' 의 아이폰은 상대 기기다
    const partner = /지원|호환|연동|연결|사용할|쓸\s*수|쓰는/.test(text);
    return brandsIn(text).some(({ name, start }) => {
      if (hits.some((h) => start >= h.start && start < h.end) || inName(now, name)) return false;
      if (partner && /^(?:iphone|galaxy|macbook|애플|삼성|구글|gram)$/.test(name)) return false;
      // '레이저' 는 프린터의 갈래이기도 하다
      if (name === "레이저" || instead(text, start)) return false;
      for (const word of text.slice(start).split(/\s+/).slice(0, 6)) {
        const plain = word.replace(/[(),·/]/g, "");
        if (/^등(?:은|는|이|도)$/.test(plain)) return true;
        if (PARTICLE.test(plain)) return nameLike(plain.slice(0, -1));
        if (!nameLike(plain)) return false;
      }
      return false;
    });
  };

  /** 같은 질문의 이름들에서 맨 앞 낱말 — 대개 만든 곳이다 */
  const makers = new Set([...entities, ...pool].map((e) => foldText(e.name.split(/[\s(]/)[0] ?? "")).filter((w) => w.length >= 2 && !/^\d/.test(w)));
  /** '크레마 팔레트는 …' — 다른 만든 곳의 이름으로 여는 주어다 */
  const maker = (text: string, now: string | null): boolean => {
    const topic = /^((?:\S+\s+){0,3}?\S+?)(?:(?:은|는)\s|(?:이|가)\s+(?=(?:더|가장|훨씬)\s))/.exec(text.replace(/\([^)]*\)/g, ""))?.[1];
    const first = topic ? foldText(topic.split(/\s+/)[0]!) : "";
    return makers.has(first) && !goodsWords.has(first) && !inName(now, first) && subjects(text, now).length === 0;
  };
  const goodsWords = new Set(goods.map((g) => foldText(g)));
  /** 'GSR 은 해머 기능이 없어…' — 다른 제품의 이름에 든 영문 약자가 주어다. 'ANC 는' · 'USB 는' 은 이름이 아니다 */
  const letters = new Set([...entities, ...pool].flatMap((e) => e.name.match(/(?<![A-Za-z0-9])[A-Z]{3,}(?![A-Za-z0-9])/g) ?? []).filter((w) => !/^(?:ANC|USB|LED|OLED|QLED|MLED|QHD|FHD|UHD|WQHD|IPS|HDR|PRO|MAX|MINI|PLUS|AIR|ULTRA|HDD|SSD|NVME|LTE|GPS|TWS|DRC|BLDC|WIFI|HDMI|AMOLED|RGB|TKL|IOT|HEPA|UVC|THE|NEW|AMD|RTX|GTX|DDR|HDT)$/.test(w)));

  const words = goods.filter((g) => g.length >= 1).map((g) => g.replace(/\s+/g, "\\s*"));
  /** '필터 샤워기는' · '미니 프로젝터는' — 물건 이름이 주어다 */
  const topic = words.length > 0 ? new RegExp(`(?:^|[\\s,(])(?:[가-힣A-Za-z]{1,6}\\s*)?(?:${words.join("|")})(?:은|는|의\\s*경우)(?=[\\s,])`) : null;
  /** '일반적인 전자동 머신의 우유 스팀기는 …' */
  const usual = words.length > 0 ? new RegExp(`일반(?:적인)?\\s*(?:[가-힣A-Za-z]{1,6}\\s*){0,2}(?:${words.join("|")}|제품|모델|기종|머신|기기)(?!\\s*(?:대비|보다|에\\s*비))`) : null;
  /** 물건 이름이 주어나 때매김말로 놓였다 — '로봇청소기 가운데는' · '리더기 중 …' */
  const subject = words.length > 0 ? new RegExp(`(?:${words.join("|")})(?:은|는|이|가|도|의|를|을|에서|라도|\\s*(?:중|가운데|대부분|제품|모델))`) : null;
  /** '액션캠보다 짐벌형 카메라가 더 …' — 물건 갈래끼리 견준다. '일반 베개보다 단단하게' 는 이 제품 이야기다 */
  const rival = words.length > 0 ? new RegExp(`(?<!(?:일반|보통|기존|다른|이전)\\s?)(?:${words.join("|")})보다\\s[^,.]{1,24}(?:이|가)\\s*(?:더\\s|훨씬)`) : null;

  const strange: Who["strange"] = (text, now) => {
    const hits = find(text);
    const overlaps = (start: number, end: number) => hits.some((h) => start < h.end && end > h.start);
    const code = [...text.matchAll(MODEL)].some(({ 0: word, index }) => {
      if (SPEC.test(word) || VERSUS.test(text.slice(index + word.length)) || instead(text, index)) return false;
      return !hits.some((h) => index >= h.start && index < h.end) && !inName(now, foldText(word));
    });
    const korean = [...text.matchAll(KOREAN_MODEL)].some((m) => !overlaps(m.index, m.index + m[0].length) && !inName(now, foldText(m[1]!)) && !instead(text, m.index));
    // 이 답은 부르지 않았지만 다른 답이 권한 제품이 주어로 나왔다
    const known = outside.find(text).some((h) => !overlaps(h.start, h.end) && /^\s*(?:\([^)]*\)\s*)?(?:은|는|이|가|도)(?=[\s,])/.test(text.slice(h.end)) && !inName(now, foldText(text.slice(h.start, h.end))) && !instead(text, h.start));
    const latin = [...text.matchAll(LATIN_TOPIC)].some((m) => {
      const at = m.index + m[0].indexOf(m[1]!);
      return isName(m[1]!) && !overlaps(at, at + m[1]!.length) && !m[1]!.split(/\s/).every((w) => inName(now, foldText(w))) && !instead(text, at);
    });
    const short = [...text.matchAll(/(?<![A-Za-z0-9])([A-Z]{3,})(?:은|는)(?=[\s,])/g)].some((m) => letters.has(m[1]!) && !inName(now, foldText(m[1]!)) && !overlaps(m.index, m.index + m[1]!.length));
    const spec = SPEC_TOPIC.exec(text)?.[1];
    const like = [...text.matchAll(UNKNOWN_LIKE)].some((m) => !overlaps(m.index, m.index + m[1]!.length));
    return code || korean || short || like || (spec !== undefined && !inName(now, foldText(spec))) || latin || known || (OTHERS.test(text) && subjects(text, now).length === 0) || maker(text, now) || foreign(text, now, hits);
  };

  return {
    find,
    subjects,
    strange,
    aside: (text, slug) => {
      const bare = text.replace(/\([^)]*\)/g, (m) => " ".repeat(m.length));
      return bare !== text && !find(bare).some((h) => h.slug === slug) && strange(bare, null);
    },
    one: (text) => only(subjects(text)),
    titled: (text) => only(find(text).filter((h) => !VERSUS.test(text.slice(h.end)))),
    against: (text, slug) => {
      const all = find(text).filter((h) => h.slug === slug);
      return all.length > 0 && all.every((h) => VERSUS.test(text.slice(h.end)));
    },
    branded: (text) => brandsIn(text).length > 0,
    anyName: (text) =>
      find(text).length > 0 ||
      outside.find(text).length > 0 ||
      brandsIn(text).some((b) => b.name !== "레이저") ||
      (text.match(MODEL) ?? []).some((w) => !SPEC.test(w)) ||
      (text.match(/[A-Z][a-z]{2,}/g) ?? []).some((w) => !COMMON_LATIN.test(w)) ||
      text.split(/[\s,.()·/]+/).some((w) => makers.has(foldText(w.replace(PARTICLES, ""))) && !COMMON_FIRST.test(w) && !/^[A-Z]{2,4}(?:[가-힣]|$)/.test(w)),
    beside: (text, slug) => {
      const hits = find(text);
      // '브라더 DCP-T730DW' 처럼 이름 바로 앞에 붙은 브랜드는 그 제품의 것이다
      return brandsIn(text).some((b) => b.name !== "레이저" && !hits.some((h) => (b.start < h.end && b.end > h.start) || /^\s*$/.test(text.slice(b.end, h.start))) && !inName(slug, b.name));
    },
    aboutAll: (text) => {
      // '물에 강한 액션캠은 아닙니다' 의 주어는 적히지 않은 한 제품이다
      const s = text.replace(NOT_A, " ");
      return !THIS_ONE.test(s) && (CLASS.test(s) || subject?.test(s) === true);
    },
    aboutEvery: (text) => !THIS_ONE.test(text) && (EVERY.test(text) || (topic?.test(text) ?? false) || (rival?.test(text) ?? false) || (/^일반/.test(text) && (usual?.test(text) ?? false))),
    aboutBoth: (text) => BOTH.test(text),
  };
};
