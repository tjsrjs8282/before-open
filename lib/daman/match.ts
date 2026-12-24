// 글 속의 제품 이름을 GenRank.com 이 적어 준 이름과 짝짓는다.
// 띄어쓰기 · 괄호 · 대소문자 · 한글과 영문이 답마다 달라서 글자만 남겨 견주고, 자리는 원래 글의 자리로 돌려준다.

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
  ["티피링크", "tp-link", "tplink"], ["넷기어", "netgear"], ["아이피타임", "iptime"], ["가민", "garmin"], ["어메이즈핏", "amazfit"], ["샌디스크", "sandisk"], ["시게이트", "seagate", "씨게이트"],
  ["드롱기", "delonghi", "de'longhi"], ["브레빌", "breville"], ["네스프레소", "nespresso"], ["테팔", "tefal"], ["코웨이", "coway"], ["위닉스", "winix"], ["발뮤다", "balmuda"], ["보네이도", "vornado"],
  ["보쉬", "bosch"], ["마끼다", "makita", "마키타"], ["디월트", "dewalt"], ["밀워키", "milwaukee"], ["콜맨", "coleman"], ["웨버", "weber"], ["스탠리", "stanley"], ["써모스", "thermos"],
  ["시디즈", "sidiz"], ["템퍼", "tempur"], ["지누스", "zinus"], ["휘슬러", "fissler"], ["허먼밀러", "herman miller"], ["스틸케이스", "steelcase"],
  ["구글", "google"], ["오포", "oppo"], ["비보", "vivo"], ["원플러스", "oneplus"], ["화웨이", "huawei"], ["아카라", "aqara"], ["리마커블", "remarkable"], ["오닉스", "onyx"], ["무스냅", "musnap"],
  ["유그린", "ugreen"], ["토지로", "tojiro"], ["크루셜", "crucial"], ["델", "dell"], ["파나소닉", "panasonic"], ["유라", "jura"], ["블랙앤데커", "black+decker", "블랙앤데커"], ["소노스", "sonos"], ["크레마", "crema"], ["코보", "kobo"], ["리디", "ridi", "리디북스"], ["스노우피크", "snow peak"],
  ["베이스어스", "baseus"], ["디베아", "dibea"], ["코로스", "coros"], ["조지루시", "zojirushi"], ["가누다", "kanuda"], ["완보", "wanbo"], ["노비타", "novita"], ["이케아", "ikea"], ["라이카", "leica"], ["아트뮤", "artmu"],
  ["씰리", "sealy"], ["에디파이어", "edifier"], ["미북", "meebook"], ["락앤락", "locknlock", "lock&lock"], ["쿡테크", "cuktech"], ["빅토리녹스", "victorinox"], ["이누스", "inus"], ["미야비", "miyabi"], ["즈윌링", "zwilling", "쯔빌링"], ["웍스", "worx"],
  ["투키", "toocki"], ["스웰", "s'well"], ["시몬스", "simmons"], ["블루밍", "blooming"], ["크리에이티브", "creative"], ["게이트맨", "gateman"], ["도루코", "dorco"], ["루메나", "lumena"], ["퀵슬립", "quicksleep"], ["앱코", "abko"],
  ["바디럽", "bodyluv"], ["쿠쿠", "cuckoo"], ["예티", "yeti"], ["하이드로플라스크", "hydro flask", "하이드로 플라스크"], ["해피콜", "happycall"], ["렉슨", "lexon"], ["몽제", "mongze"], ["듀벨", "dewbell"], ["꾸버스", "koovers"], ["우팅", "wooting"],
  ["페트로막스", "petromax"], ["아이닉", "inick", "inic"], ["라씨", "lacie"], ["이어펀", "earfun"], ["콕스", "cox"], ["듀오백", "duoback"], ["휴먼스케일", "humanscale"], ["도시바", "toshiba"], ["뱅앤올룹슨", "b&o", "bang & olufsen"], ["닥터피엘", "dr.piel"],
  ["하만카돈", "harman kardon", "harman/kardon"], ["기가바이트", "gigabyte"], ["하이센스", "hisense"], ["슈퍼노트", "supernote"], ["후지쯔", "fujitsu"], ["올림푸스", "olympus"], ["리코", "ricoh"], ["낫싱", "nothing"], ["포코", "poco"], ["레드미", "redmi"],
  ["헹켈", "henckels"], ["우스토프", "wusthof", "wüsthof", "뷔스토프"], ["스캔팬", "scanpan"], ["그린팬", "greenpan"], ["솔로스토브", "solo stove"], ["코베아", "kovea"], ["야마하", "yamaha"], ["데논", "denon"], ["클립쉬", "klipsch"], ["트론스마트", "tronsmart"],
  ["트리빗", "tribit"], ["사운드피츠", "soundpeats"], ["아울라", "aula", "독거미"], ["포텐식", "potensic"], ["예일", "yale"], ["솔리티", "solity"], ["돌체구스토", "dolce gusto", "돌체 구스토"], ["네스카페", "nescafe", "nescafé"], ["멜리타", "melitta", "밀리타"],
  ["크룹스", "krups"], ["쿠진아트", "cuisinart"], ["boox", "북스", "부크스"],
];
/** 브랜드 대신 부르는 제품 줄 이름 — '픽셀 10a' · '버즈4 프로' */
const LINES: readonly (readonly string[])[] = [
  ["galaxy", "갤럭시"], ["iphone", "아이폰"], ["pixel", "픽셀"], ["airpods", "에어팟"], ["buds", "버즈"], ["macbook", "맥북"], ["kindle", "킨들"], ["gram", "그램"], ["legion", "리전"], ["bespoke", "비스포크"],
];
/** 이름 뒤에 붙는 말도 답마다 한글과 영문이 섞인다. 영문으로 모아야 'ProUltra' 처럼 붙여 쓴 것도 맞는다 */
const WORDS: readonly (readonly string[])[] = [
  ["ultra", "울트라"], ["pro", "프로"], ["max", "맥스"], ["plus", "플러스"], ["mini", "미니"], ["air", "에어"], ["lite", "라이트"], ["neo", "네오"], ["slim", "슬림"],
  ["watch", "워치"], ["band", "밴드"], ["smart", "스마트"], ["fit", "핏"], ["fold", "폴드"], ["flip", "플립"], ["book", "북"], ["note", "노트"], ["scribe", "스크라이브"], ["paper", "페이퍼"], ["white", "화이트"],
  ["series", "시리즈"], ["action", "액션"], ["pocket", "포켓"], ["momentum", "모멘텀"], ["detect", "디텍트"], ["jet", "제트", "젯"], ["hub", "허브"], ["cinebeam", "시네빔"], ["nebula", "네뷸라"], ["capsule", "캡슐"],
  ["desktop", "데스크톱", "데스크탑"], ["portable", "포터블"], ["elements", "엘리먼츠"], ["touch", "터치"], ["power", "파워"], ["classic", "클래식"], ["prime", "프라임"], ["osmo", "오즈모"], ["forerunner", "포러너"], ["fenix", "피닉스", "페닉스"], ["venu", "베뉴"], ["pace", "페이스"], ["motif", "모티프"], ["palette", "팔레트"], ["pebble", "페블"], ["clara", "클라라"], ["libra", "리브라"],
  ["elipsa", "엘립사"], ["colour", "color", "컬러"], ["poke", "포크"], ["tab", "탭"], ["mogo", "모고"], ["halo", "헤일로"], ["horizon", "호라이즌"], ["nova", "노바"], ["mars", "마스"], ["luna", "루나"], ["maggo", "맥고"], ["omen", "오멘"], ["victus", "빅터스"],
  ["nitro", "니트로"], ["predator", "프레데터"], ["helios", "헬리오스"], ["ideapad", "아이디어패드"], ["zenbook", "젠북"], ["vivobook", "비보북"], ["zephyrus", "제피러스"], ["strix", "스트릭스"], ["omnibook", "옴니북"], ["ultragear", "울트라기어"], ["odyssey", "오디세이"],
  ["tkl", "텐키리스"], ["viper", "바이퍼"], ["deathadder", "데스애더", "데스에더"], ["superlight", "슈퍼라이트"], ["huntsman", "헌츠맨"], ["combo", "콤보"], ["charge", "차지"], ["soundlink", "사운드링크"], ["flex", "플렉스"], ["emberton", "엠버튼"], ["liberty", "리버티"],
  ["quietcomfort", "콰이어트컴포트", "qc"], ["headphones", "헤드폰"], ["earbuds", "이어버드"], ["melobuds", "멜로버즈"], ["freebuds", "프리버즈"], ["aeron", "에어론"], ["embody", "엠바디"], ["gesture", "제스처"], ["magnifica", "마그니피카"], ["dinamica", "디나미카"],
  ["dedica", "데디카"], ["vertuo", "버츄오"], ["essenza", "에센자"], ["lattego", "라떼고", "latte go"], ["bambino", "밤비노"], ["barista", "바리스타"], ["express", "익스프레스"], ["genio", "지니오"], ["freestyle", "프리스타일"], ["gaming", "게이밍"], ["hero", "히어로"],
  ["lumix", "루믹스"], ["expansion", "익스팬션"], ["passport", "패스포트"], ["extreme", "익스트림"], ["shield", "쉴드", "실드"], ["rugged", "러기드"], ["archer", "아처"], ["ecotank", "에코탱크"], ["traveler", "traveller", "트래블러"], ["signature", "시그니처"],
  ["hybrid", "하이브리드"], ["premium", "프리미엄"], ["studio", "스튜디오"], ["aura", "오라"], ["edge", "엣지"], ["space", "스페이스"], ["motion", "모션"], ["nano", "나노"], ["powerbank", "power bank", "파워뱅크"], ["precision", "프리시전"], ["brewer", "브루어"], ["mk", "마크"], ["move", "무브"], ["compact", "컴팩트", "콤팩트"], ["active", "액티브"],
];
const ALL = [...BRANDS, ...LINES, ...WORDS];
const CALLED = new Map(ALL.flatMap(([main, ...others]) => others.map((o) => [o, main!] as const)));
const escaped = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const OTHER_NAME = new RegExp([...CALLED.keys()].sort((x, y) => y.length - x.length).map((w) => (/^[a-z]/.test(w) ? `(?<![a-z])${escaped(w)}(?![a-z])` : escaped(w))).join("|"), "gi");

/** 글자만 남긴 꼴 — 이름끼리 견줄 때 */
export const foldText = (raw: string): string => fold(raw).text;

/** '오닉스 북스 고 7' 의 '고' — 다른 데서는 흔한 말끝이라 여기서만 바꾼다 */
const BOOX_GO = /(?<=(?:북스|boox)\s?)고(?=\s?\d)/gi;

/** 한 문장을 여러 번 견주므로 접은 꼴을 잠깐 적어 둔다 */
const folds = new Map<string, Folded>();
const FOLDS_MAX = 6000;

const fold = (raw: string): Folded => {
  const known = folds.get(raw);
  if (known) return known;
  if (folds.size >= FOLDS_MAX) folds.clear();
  const made = foldNew(raw);
  folds.set(raw, made);
  return made;
};

const foldNew = (raw: string): Folded => {
  const calls = new Map([...raw.matchAll(OTHER_NAME)].map((m) => [m.index, m[0]] as const));
  const go = new Set([...raw.matchAll(BOOX_GO)].map((m) => m.index));
  let text = "";
  const at: number[] = [];
  const put = (word: string, start: number, end: number) => {
    for (let k = 0; k < word.length; k++) {
      text += word[k];
      at.push(k === word.length - 1 ? end : start);
    }
  };
  for (let i = 0; i < raw.length; i++) {
    const called = calls.get(i);
    if (called) {
      put(CALLED.get(called.toLowerCase())!, i, i + called.length - 1);
      i += called.length - 1;
      continue;
    }
    const c = raw[i]!.toLowerCase();
    if (go.has(i)) put("go", i, i);
    else if (c === "+") put("plus", i, i);
    else if (/[0-9a-z가-힣]/.test(c)) put(c, i, i);
  }
  return { text, at };
};

const BRAND_WORDS = BRANDS.map(([main]) => main!);
const NAME_WORDS = [...BRAND_WORDS, ...LINES.map(([main]) => main!)].sort((a, b) => b.length - a.length);

/** 브랜드나 제품 줄 이름이 적힌 자리 — 우리가 이름을 모르는 제품을 알아채는 데 쓴다 */
export const brandsIn = (raw: string): { name: string; start: number; end: number }[] => {
  const { text, at } = fold(raw);
  const out: { name: string; start: number; end: number }[] = [];
  const taken = new Uint8Array(raw.length + 1);
  for (const name of NAME_WORDS) {
    for (let from = text.indexOf(name); from !== -1; from = text.indexOf(name, from + 1)) {
      const start = at[from]!;
      const end = at[from + name.length - 1]! + 1;
      // '모바일' 의 모바, '보스턴' 의 보스 — 낱말의 앞에서 시작하고, 두 자짜리는 뒤도 끊겨야 한다
      if (/[0-9a-z가-힣]/i.test(raw[start - 1] ?? "") || taken[start]) continue;
      if (name.length <= 2 && /[a-z가-힣]/i.test(raw[end] ?? "") && !/^(?:은|는|이|가|의|도|와|과|를|을|에)(?:\s|$)/.test(raw.slice(end))) continue;
      taken.fill(1, start, end);
      out.push({ name, start, end });
    }
  }
  return out.sort((a, b) => a.start - b.start);
};

/** 이름 끝에 붙는 꾸밈말 — '저스 에어빔 빔프로젝터' 를 답은 '저스 에어빔' 이라 부른다 */
const TAIL_WORD =
  /^(?:미니|휴대용|가정용|사무용|업무용|캠핑용|차박|차량용|무선|유선|소형|대형|접이식|화이트|블랙|정품|국내정품|세트|단품|시리즈|series|계열|라인|라인업|제품군|모델|구성|\d+K|FHD|UHD|QHD|(?:미니\s*)?(?:빔\s*)?프로젝터|빔|노트북|게이밍노트북|모니터|이어폰|헤드폰|헤드셋|스피커|사운드바|(?:로봇|무선)?청소기|선풍기|서큘레이터|제습기|공기청정기|음식물처리기|에어프라이어|커피머신|보조배터리|파워뱅크|스마트워치|키보드|마우스|스마트폰|비데|(?:후라이|프라이)팬|매트리스|토퍼|베개|의자|체어|리더기|이북리더기|전자책|태블릿|프린터|복합기|공유기|증폭기|확장기|카메라|액션캠|드론|외장\S*|SSD|HDD|power|bank|도어락|샤워기|필터|전동\s*드릴|드릴|드라이버|화로대|그릴|그리들|불판|텀블러|칼|식도|냄비|무드등|조명|스탠드|수납장|식물재배기)$/i;

/** '5000mAh' · '27인치' · '2L' 을 걷으면 번호도 영문도 남지 않는 조각은 이름이 아니라 규격이다 */
const UNIT = /\d+(?:(?:mah|wh|gb|tb|kg|hz|cm|mm|ml|in1|w|l|g|k|v)(?![a-z])|인치|형|안시(?:루멘)?|루멘|평(?:형)?|인용|단|종|구|세대|년형)/g;
const isSpec = (model: string): boolean => !/[0-9a-z]/.test(model.replace(UNIT, ""));

type How = "full" | "base" | "model";

/** 브랜드 뒤에서 그것만으로도 이름 노릇을 하는 말 — '앤커 사운드코어 리버티' 를 '사운드코어 리버티' 라 부른다 */
const SUB_BRANDS = new Set([
  ...LINES.map(([main]) => main!), "boox", "사운드코어", "nebula", "돌체구스토", "레드미", "포코",
  ...["cinebeam", "capsule", "osmo", "forerunner", "fenix", "venu", "palette", "pebble", "clara", "libra", "elipsa", "mogo", "maggo", "omen", "victus", "nitro", "predator", "helios", "ideapad", "zenbook", "vivobook", "zephyrus", "strix", "omnibook", "ultragear", "odyssey"],
  ...["viper", "deathadder", "superlight", "huntsman", "soundlink", "emberton", "liberty", "quietcomfort", "melobuds", "freebuds", "aeron", "embody", "gesture", "magnifica", "dinamica", "dedica", "vertuo", "essenza", "lattego", "bambino", "genio", "freestyle", "lumix", "archer", "ecotank", "momentum"],
]);
/** 모델 번호 — 'LX60HD' · 'BD-N330T'. 규격('10000mAh' · 'RTX5060' · 'Win11')은 아니다 */
const CODE = /^(?=(?:.*[a-z]){1})(?=(?:.*\d){2})[a-z0-9][a-z0-9-]{3,}$/i;
const NOT_CODE = /^(?:rtx|gtx|win|ddr|usb|wifi|hdmi|ipx?|mk|gen|ver|core|\d+(?:년형|세대|in1|p|k|x)$)/i;

/** 이름 하나를 답이 부를 만한 꼴들 */
const patterns = new Map<string, [string, How][]>();
const patternsOf = (name: string): [string, How][] => {
  const known = patterns.get(name) ?? patternsNew(name);
  patterns.set(name, known);
  return known;
};
const patternsNew = (name: string): [string, How][] => {
  const out = new Map<string, How>();
  const add = (s: string, how: How, min = 3) => {
    const f = foldText(s);
    if (f.length >= min && !out.has(f)) out.set(f, how);
  };
  const bare = name.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  const words = bare.split(" ");
  add(name, "full");
  // '전동 드릴 (보쉬 GSR 120-LI)' 의 '전동 드릴' 은 이름이 아니다
  if (!words.every((w) => TAIL_WORD.test(w) || w === "전동")) add(bare, "full");
  const inner = /\(([^)]*)\)/.exec(name)?.[1] ?? "";
  if (/\d/.test(inner) && /[a-z가-힣]/i.test(inner)) add(inner, "model", 5);

  // 뒤의 꾸밈말을 뗀 꼴
  let to = words.length;
  while (to > 2 && TAIL_WORD.test(words[to - 1]!)) add(words.slice(0, --to).join(" "), "base", 4);
  // 모델 번호까지만 부르는 꼴 — '샤오미 17T 라이카' 를 '샤오미 17T'
  const code = words.findIndex((w, i) => i >= 1 && /\d/.test(w) && !TAIL_WORD.test(w));
  if (code >= 1 && code + 1 < to) {
    let end = code + 1;
    while (end < to && VARIANT.test(` ${words[end]}`)) end++;
    if (end < to) add(words.slice(0, end).join(" "), "base", 4);
  }
  // 가운데 낀 물건 이름을 뺀 꼴 — '버디쿡 에어프라이어 3.9L' 를 '버디쿡 3.9L'
  const lean = words.filter((w, i) => i === 0 || !TAIL_WORD.test(w));
  if (lean.length >= 2 && lean.length < words.length) add(lean.join(" "), "base", 5);
  // 모델 번호로만 부르는 꼴 — '노비타 콤팩트 비데 BD-N330T' 를 '노비타 BD-N330T' · 'BD-N330T'
  for (const word of name.replace(/[()[\],]/g, " ").split(/\s+/)) {
    if (!CODE.test(word) || NOT_CODE.test(word) || isSpec(foldText(word))) continue;
    add(word, "model", 5);
    const last = word.split("-").at(-1)!;
    if (last !== word && /^[a-z]{1,4}\d{2,}[a-z]*$/i.test(last)) add(last, "model", 5);
  }
  // 제품 줄 이름을 건너뛴 꼴 — '에코백스 디봇 T80 옴니' 를 '에코백스 T80 옴니'
  if (to >= 3 && !/\d/.test(words[1]!) && /\d/.test(words[2]!) && words[2]!.length >= 3) add([words[0], ...words.slice(2, to)].join(" "), "model", 5);
  if (to >= 2 && SUB_BRANDS.has(foldText(words[1]!))) add(words.slice(1, to).join(" "), "model", 5);
  // 브랜드를 뺀 꼴 — 숫자가 들어 있고 넉 자는 넘어야 다른 말과 헷갈리지 않는다
  for (const [, how] of [...out].slice(0, 1)) {
    if (words.length < 2 || how !== "full") break;
    for (const end of new Set([words.length, to])) {
      const model = foldText(words.slice(1, end).join(" "));
      if (model.length >= 4 && /\d/.test(model) && /[a-z가-힣]/.test(model) && !isSpec(model) && !out.has(model)) out.set(model, "model");
    }
  }
  return [...out];
};

/** 이름 바로 뒤에 붙어 다른 제품으로 만드는 말 — 'S10' 과 'S10 Ultra' 는 다른 물건이다 */
const VARIANT = /^\+|^\s*(?:(?:pro|max[a-z]?|ultra|plus|mini|lite|air|se|fe|neo|slim|move|compact|active(?!\s*noise)|xl|i{2,3}|mk\s?(?:\d|i+)|mark\s?(?:\d|i+))(?![a-z])|무브(?!먼트)|컴팩트|콤팩트|액티브(?!\s*노이즈)|프로(?!젝|그|세|필)|맥스|울트라|플러스|미니(?!빔|멀)|라이트(?!닝|\s*(?:가|를|는|로))|네오|슬림(?!한|하))/i;

/** '가민 포러너' 뒤의 ' 970' — 숫자 없는 이름에 모델 번호가 이어지면 다른 제품이다. '…180분' 같은 셈은 아니다 */
const NUMBERED = /^\s?(?:[A-Za-z]-?)?\d{1,4}(?!\d|[.,]\d|\s*(?:원|만|천|시간|분|일|개|g|kg|인치|mm|cm|W|mAh|Hz|Pa|L|형|년|월|주|명|평|점|위|배|단|종|장|%|~|·|세대))/;

export interface Matcher {
  find(text: string): Hit[];
}

export const createMatcher = (entities: readonly NamedEntity[]): Matcher => {
  // 같은 꼴이 두 제품을 가리키면 온 이름인 쪽만 남기고, 가를 수 없으면 버린다
  const byText = new Map<string, { slug: string; how: How }[]>();
  for (const e of entities) for (const [p, how] of patternsOf(e.name)) byText.set(p, [...(byText.get(p) ?? []), { slug: e.slug, how }]);
  const all = [...byText]
    .flatMap(([p, owners]) => {
      const full = owners.filter((a) => a.how === "full");
      const mine = full.length > 0 ? full : new Set(owners.map((a) => a.slug)).size === 1 ? owners.slice(0, 1) : [];
      return mine.map(({ slug, how }) => ({ slug, how, p }));
    })
    .sort((a, b) => b.p.length - a.p.length || a.slug.localeCompare(b.slug));
  const brandOf = new Map(entities.map((e) => [e.slug, foldText(e.name.split(/\s+/)[0] ?? "")]));

  return {
    find: (raw) => {
      const folded = fold(raw);
      const hits: Hit[] = [];
      const taken = new Uint8Array(raw.length);
      const brands = brandsIn(raw);
      for (const { slug, how, p } of all) {
        for (let from = folded.text.indexOf(p); from !== -1; from = folded.text.indexOf(p, from + 1)) {
          const start = folded.at[from]!;
          const end = folded.at[from + p.length - 1]! + 1;
          // S10 이 S100 · S10S · XS10 · S10 Ultra 안에서 걸리지 않게 앞뒤를 본다
          if (/[a-z0-9]/.test(p[0]!) && /[a-z0-9]/i.test(raw[start - 1] ?? "")) continue;
          if (/[a-z0-9]/.test(p[p.length - 1]!) && /[a-z0-9]/i.test(raw[end] ?? "")) continue;
          if (how === "model") {
            // '스마트밴드 11' 속의 '밴드 11', '샤오미 밴드 11' 의 '밴드 11' 은 화웨이 것이 아니다
            if (/[0-9a-z가-힣]/i.test(raw[start - 1] ?? "")) continue;
            const before = brands.findLast((b) => b.end <= start && /^\s*$/.test(raw.slice(b.end, start)));
            if (before && !(brandOf.get(slug) ?? "").includes(before.name) && !before.name.includes(brandOf.get(slug) ?? "?")) continue;
          }
          if (taken.subarray(start, end).some(Boolean)) continue;
          taken.fill(1, start, end);
          const rest = raw.slice(end);
          if (!VARIANT.test(rest) && !(NUMBERED.test(rest) && !/\d/.test(raw.slice(start, end)))) hits.push({ slug, start, end });
        }
      }
      return hits.sort((a, b) => a.start - b.start);
    },
  };
};
