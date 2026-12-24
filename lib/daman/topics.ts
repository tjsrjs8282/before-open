// '다만'이 무엇에 대한 말인지 가른다. 스티커의 그림과 색, 같은 말끼리 묶는 데 쓴다.
// 위에서부터 먼저 맞는 것으로 정한다 — '세척할 때 소음이 크다'는 소음이다.

export const TOPIC_IDS = ["noise", "weight", "service", "durable", "heat", "body", "fit", "power", "care", "app", "size", "price", "perform", "etc"] as const;
export type TopicId = (typeof TOPIC_IDS)[number];

interface Topic {
  label: string;
  pattern: RegExp;
  /** 갈래 안에서 서로 다른 이야기 — 같은 이야기끼리만 한 장으로 묶는다. 없으면 갈래가 곧 한 이야기다. */
  facets?: Record<string, RegExp>;
}

export const TOPICS: Record<TopicId, Topic> = {
  noise: { label: "소음", pattern: /소음|시끄|데시벨|\bdB\b|소리(?:가|도)\s*(?:크|커|큰|나|거슬|꽤|다소|제법)|진동/i },
  weight: { label: "무게", pattern: /무게|무겁|무거|중량|묵직|들고 다니|휴대|한\s*손에\s*부담|\d(?:\.\d+)?\s?(?:kg|킬로그램|그램|g)(?:이|으로|라)/ },
  service: { label: "수리 · 보증", pattern: /A\s?\/\s?S|에이에스|\bAS\b|수리|보증|직구|해외\s*(?:구매|배송|직배송)|정식\s*(?:수입|발매|출시)|부품|고객\s?센터|단종|구형|출시된 지/i },
  durable: {
    label: "내구성",
    pattern: /내구|코팅|벗겨|고장|고질병|수명|흠집|스크래치|긁|녹(?:이|슬|에)|변색|꺼짐|꺼질|마모|무뎌|파손|깨(?:지|질)|번인|잔상/,
    facets: { coating: /코팅|벗겨/, scratch: /흠집|스크래치|긁/, sag: /꺼짐|꺼질/, burn: /번인|잔상/, rust: /녹(?:이|슬|에)|변색/, edge: /무뎌|이가\s*나/ },
  },
  heat: { label: "열", pattern: /발열|뜨거|과열|온도가\s*(?:오르|올라)|화상/ },
  body: {
    label: "몸에 닿는 느낌",
    pattern:
      /착용|(?<![가-힣])귀(?:가|에|를| )|착좌|좌판|앉|허리|요추|(?<![가-힣])목(?:이|을)|목받침|머리받침|헤드레스트|팔걸이|손목|손에\s*(?:안\s*)?맞|그립|쿠션|푹신|딱딱|단단|통증|(?<![가-힣])땀|통풍이|답답|(?<![일교])체형|체중|체구|(?<![가-힣])키가|자세(?!한|히)|눕|(?<![가-힣])잠(?:을|이|자|버릇|자리|결)|피부/,
    facets: { hard: /단단|딱딱/, soft: /푹신|꺼지/, fit: /(?<![가-힣])키가|(?<![일교])체형|체중|체구|발이|작은\s*(?:사람|분)|덩치/, ear: /(?<![가-힣])귀/, sweat: /(?<![가-힣])땀|통풍이|덥|답답/, wrist: /손목|손에|그립/, press: /압박|조이|눌/ },
  },
  fit: {
    label: "설치 · 호환",
    pattern: /호환|설치|문턱|규격|단자|인덕션|아이폰|안드로이드|윈도|맥(?:북|에서|OS)|포트(?:가|는|도)|USB|HDMI|동글|벽에|배관|타공|철거|급수\s*호스|밸브|보강판|앙카|지원하지|미지원|지원되지/i,
    facets: { sill: /문턱/, phone: /아이폰|안드로이드|휴대폰/, port: /단자|포트|USB|HDMI|동글/i, mount: /설치|벽|배관|타공|철거|급수\s*호스|밸브|보강판|앙카/, hob: /인덕션/ },
  },
  power: {
    label: "배터리 · 전기",
    pattern: /배터리|충전|사용\s*(?:시간|기간)|재생\s*시간|비행\s*시간|전력|전기|전원|콘센트|어댑터/,
    facets: { life: /시간|기간|짧|오래/, replace: /교체|갈\s|갈아/, plug: /콘센트|전원|어댑터|내장/ },
  },
  care: {
    label: "청소 · 관리",
    pattern: /세척|씻|분해|관리|필터|먼지통|물통|물탱크|양액|오수|물때|걸레|냄새|곰팡이|소모품|먼지\s?봉투|교체|닦|기름|찌꺼기|위생|비워|탈부착/,
    facets: { parts: /소모품|먼지\s?봉투|세제|필터/, tank: /물통|물탱크|양액|먼지통|오수|비워|비우/, smell: /냄새|곰팡이|물때/, wash: /세척|씻|분해|닦|기름/ },
  },
  app: { label: "앱 · 설정", pattern: /앱(?:이|은|을|에|의|\s)|소프트웨어|설정|펌웨어|업데이트|연동|음성\s*(?:안내|비서|인식)|한국어|한글|메뉴|조작|초기\s*세팅|구독|광고|원격|제어|리모컨|터치\s*컨트롤/ },
  size: {
    label: "크기 · 자리",
    pattern: /부피|자리를|자리가|공간|크기|큼직|높이|폭이|두께|두꺼|좁은\s*(?:집|방|곳|책상|조리대)|용량|사이즈|길이|접히지|다소\s*(?:큽|큰|크)|매우\s*큰|기체가\s*커|통풍\s*(?:간격|구)|얕습니다/,
    facets: { height: /높이/, holds: /용량/, space: /부피|자리|공간|크기|좁은|사이즈|접히지|다소\s*(?:큽|큰|크)|매우\s*큰|기체가\s*커|통풍\s*(?:간격|구)/ },
  },
  price: { label: "값", pattern: /가격|비싸|비싼|비쌉|고가|비용|유지비|예산|값이|\d+\s?만\s?원/ },
  perform: {
    label: "성능",
    pattern:
      /성능|흡입|빨아들|속도|화질|음질|통화|카펫|러그|머리카락|모서리|구석|밝기|어둡|흐릿|해상도|화소|정확도|인식|장애물|암막|야간|밝은\s*(?:낮|거실|방|곳|실내|환경)|어두운|낮에|낮이나|안시|루멘|노이즈\s?캔슬링|저음|고음|음향|서라운드|프레임|주사율|발색|선명|색\s*처리|색감|패널|AMOLED|TFT|풍량|바람|화력|출력|기능|옵션|약하|약한|약해|약할|부족|느리|느립|제한|한계/,
    facets: {
      carpet: /카펫|러그/,
      hair: /머리카락|털/,
      corner: /모서리|구석/,
      object: /장애물|인식|전선|양말/,
      bright: /밝기|어둡|어두운|흐릿|안시|루멘|암막|야간|밝은|낮에|낮이나/,
      call: /통화|마이크/,
      quiet: /노이즈\s?캔슬링|차음/,
      sound: /음질|저음|고음|음향|서라운드/,
      picture: /화질|해상도|발색|주사율|화소|선명|색\s*처리|색감|패널|AMOLED|TFT/,
      speed: /속도|느리|느립/,
      suction: /흡입/,
      wind: /풍량|바람/,
    },
  },
  etc: { label: "그 밖에", pattern: /./, facets: {} },
};

/**
 * 갈래보다 먼저 보는 이야기 — 물건마다 되풀이되는데 위의 갈래로는 흩어지는 것들.
 * '국내 서점 앱을 못 쓴다' 는 말이 '설치 · 호환' 과 '앱' 으로 나뉘면 같은 말이 스티커 두 장이 된다.
 */
const TALKS: readonly (readonly [string, TopicId, RegExp])[] = [
  ["app-store", "app", /전자책\s*(?:앱|서비스)|서점|밀리의?\s*서재|리디|교보|플레이\s*스토어|아마존\s*생태계|폐쇄(?:형|적)/],
  ["fit-os", "fit", /운영체제|(?:윈도우?|Windows|HWP|macOS|맥OS)[^.]{0,24}(?:미포함|포함되지|없|별도|전용|설치|호환|불편|안\s|않)/i],
  ["fit-stand", "fit", /(?:상하|좌우|각도|기울기|높낮이|높이)\s*(?:각도\s*|기울기\s*)?조절|틸트|기울기만/],
  ["fit-wireless", "fit", /블루투스|통신팩|무선\s*(?:연결|인쇄|기능)|와이파이가\s*없|5G\s*(?:미|는|를|이)|LTE\s*전용/],
  ["perform-zoom", "perform", /줌|단렌즈|망원/],
  ["perform-finder", "perform", /뷰파인더/],
  ["perform-shoot", "perform", /연속\s*촬영|초당\s*\d|자동\s*초점|손떨림|스포츠(?:용|\s*촬영)|초광각/],
  ["perform-lens", "perform", /렌즈(?:\s*(?:군|선택|라인업|생태계|종류|교환|가)|를\s*(?:함께|따로|별도))/],
  ["perform-gps", "perform", /GPS|위성/i],
  ["perform-water", "perform", /방수|방진(?!\s*(?:관리|패드|매트))|침수|방적/],
  ["perform-milk", "perform", /우유|스팀|거품/],
  ["perform-grind", "perform", /분쇄기|그라인더|원두를\s*(?:갈|직접)/],
  ["perform-color", "perform", /흑백\s*(?:전용|인쇄|출력|화면|만|기기|레이저|프린터)|컬러\s*(?:화면|전자잉크|인쇄|출력|패널|미지원)/],
  ["perform-game", "perform", /내장\s*(?:라데온\s*)?그래픽|고사양\s*게임/],
  ["perform-memory", "perform", /SSD가\s*금방|메모리|\bRAM\b|(?<![가-힣])램(?:이|은|을)|저장\s*(?:공간|장치|용량)/i],
  ["perform-quietly", "perform", /ANC|노이즈\s?캔슬링|노캔|차음/i],
  ["perform-net", "perform", /\d(?:\.\d)?\s?GHz|대역|Wi.?Fi\s?[67]|와이파이\s?[67]|(?:집\s*전체|신호)[^.]{0,12}(?:터지|약|안\s*닿)/i],
  ["perform-drill", "perform", /콘크리트|시멘트|철근|토크|체결|(?:나사|비트)[^.]{0,16}(?:힘|약|과|십자)|해머\s*기능/],
  ["perform-switch", "perform", /멤브레인|스위치|타건|자기축|홀\s*이펙트/],
  ["perform-heat", "perform", /온도[^.]{0,14}(?:조절|세팅)|최대\s*온도|열순환/],
  ["perform-stick", "perform", /눌어붙|달라붙/],
  ["perform-over", "perform", /^(?!.*(?:만\s*원|가격|비싸|비쌉)).*(?:과(?:할|한)\s*(?:수|선택|편|제품|사양)|과합니다|굳이\s*필요하지)/],
  ["care-nozzle", "care", /노즐[^.]{0,16}(?:막|마르)|헤드[^.]{0,8}막/],
  ["durable-shock", "durable", /떨어뜨리|낙하|(?:외부|물리적)\s*충격|충격에/],
  ["durable-backup", "durable", /백업/],
  ["size-paper", "size", /용지함/],
  ["size-numpad", "size", /숫자\s*(?:패드|키)|텐키|(?:작은|미니)\s*배열/],
  ["size-screen", "size", /(?:화면|페이지|글씨|글자)(?:이|가)?[^.]{0,14}(?:작아|작게|작습|작은|작다)|\d인치[^.]{0,20}(?:작|좁|불편)/],
  ["size-area", "size", /사용\s*면적|\d\s?㎡|작은\s*방|넓은\s*거실/],
  ["size-yield", "size", /여러\s*잔|조리\s*면적|\d인\s*이상|수확|재배(?:할|하|량|\s*(?:포트|공간))|한\s*번에[^.]{0,16}(?:양|많이|조리|재배|굽)|여러\s*명이/],
  ["price-rental", "price", /렌탈|약정|의무\s*사용/],
  ["price-stock", "price", /물량|품귀|품절|재고|구하기가|프리미엄이\s*붙/],
];
const talkIn = (text: string) => TALKS.find(([, , pattern]) => pattern.test(text));

export const topicOf = (text: string): TopicId => talkIn(text)?.[1] ?? TOPIC_IDS.find((id) => TOPICS[id].pattern.test(text)) ?? "etc";

/** 같은 이야기인지 가르는 이름 — 갈래 안에 갈래가 있는데 어디에도 들지 않으면 null (따로 견준다) */
export const facetOf = (topic: TopicId, text: string): string | null => {
  const talk = talkIn(text);
  if (talk) return talk[0];
  const facets = TOPICS[topic].facets;
  if (!facets) return topic;
  const hit = Object.entries(facets).find(([, pattern]) => pattern.test(text));
  return hit ? `${topic}-${hit[0]}` : null;
};

/** 이 글이 건드린 이야기를 넓게 모두 — 또렷하게 뽑지 못한 말이 무엇에 대한 말이었는지 적어 둘 때 쓴다. '무게-?' 는 갈래 안의 갈래를 모른다는 뜻 */
export const facetsIn = (text: string): string[] => {
  const talks = TALKS.filter(([, , pattern]) => pattern.test(text)).map(([id]) => id);
  const out = TOPIC_IDS.filter((id) => id !== "etc" && TOPICS[id].pattern.test(text)).flatMap((id) => {
    const facets = TOPICS[id].facets;
    if (!facets) return [id as string];
    const hit = Object.entries(facets).filter(([, pattern]) => pattern.test(text));
    return hit.length > 0 ? hit.map(([name]) => `${id}-${name}`) : [`${id}-?`];
  });
  const all = [...new Set([...talks, ...out])];
  return all.length > 0 ? all : ["etc-?"];
};

/** 이 글과 같은 이야기를 건드렸을 수 있나 — 글에 담긴 이야기가 여럿이면 하나만 겹쳐도 그렇다고 본다. '크고 비싸다' 는 크기이면서 값이다 */
export const touches = (near: ReadonlySet<string>, text: string): boolean =>
  facetsIn(text).some((id) => {
    if (near.has(id)) return true;
    const talk = TALKS.find(([name]) => name === id);
    const topic = talk ? talk[1] : id.split("-")[0]!;
    // 한쪽이라도 갈래 안의 갈래를 모르면 같은 갈래의 어느 말과도 겹칠 수 있다
    return near.has(`${topic}-?`) || (id === `${topic}-?` && [...near].some((n) => n === topic || n.startsWith(`${topic}-`)));
  });
