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
  weight: { label: "무게", pattern: /무게|무겁|무거|중량|묵직|들고 다니/ },
  service: { label: "수리 · 보증", pattern: /A\s?\/\s?S|에이에스|\bAS\b|수리|보증|직구|해외\s*(?:구매|배송|직배송)|정식\s*(?:수입|발매|출시)|부품|고객\s?센터|단종|구형|출시된 지/i },
  durable: {
    label: "내구성",
    pattern: /내구|코팅|벗겨|고장|수명|흠집|스크래치|긁|녹(?:이|슬)|변색|꺼짐|꺼질|마모|파손|깨(?:지|질)|번인|잔상/,
    facets: { coating: /코팅|벗겨/, scratch: /흠집|스크래치|긁/, sag: /꺼짐|꺼질/, burn: /번인|잔상/, rust: /녹(?:이|슬)|변색/ },
  },
  heat: { label: "열", pattern: /발열|뜨거|과열|온도가\s*(?:오르|올라)|화상/ },
  body: {
    label: "몸에 닿는 느낌",
    pattern: /착용|귀(?:가|에|를| )|착좌|좌판|앉|허리|요추|목(?:이|을)|머리받침|헤드레스트|손목|손이|그립|쿠션|푹신|딱딱|단단|통증|땀|통풍|답답|체형|체중|키가|자세|눕|잠|피부/,
    facets: { hard: /단단|딱딱/, soft: /푹신|꺼지/, fit: /키가|체형|체중|발이|작은\s*(?:사람|분)|덩치/, ear: /귀/, sweat: /땀|통풍|덥|답답/, wrist: /손목|손이|그립/, press: /압박|조이|눌/ },
  },
  fit: {
    label: "설치 · 호환",
    pattern: /호환|설치|문턱|규격|단자|인덕션|아이폰|안드로이드|윈도|맥(?:북|에서|OS)|포트(?:가|는|도)|USB|HDMI|동글|벽에|배관|타공|지원하지|미지원|지원되지/i,
    facets: { sill: /문턱/, phone: /아이폰|안드로이드|휴대폰/, port: /단자|포트|USB|HDMI|동글/i, mount: /설치|벽|배관|타공/, hob: /인덕션/ },
  },
  power: {
    label: "배터리 · 전기",
    pattern: /배터리|충전|사용\s*시간|재생\s*시간|전력|전기|콘센트|어댑터/,
    facets: { life: /시간|짧|오래/, replace: /교체|갈\s|갈아/, plug: /콘센트|전원|어댑터|내장/ },
  },
  care: {
    label: "청소 · 관리",
    pattern: /세척|씻|분해|관리|필터|먼지통|물통|오수|물때|걸레|냄새|곰팡이|소모품|먼지\s?봉투|교체|닦|기름|찌꺼기|위생|비워|탈부착/,
    facets: { parts: /소모품|먼지\s?봉투|세제|필터/, tank: /물통|먼지통|오수|비워|비우/, smell: /냄새|곰팡이|물때/, wash: /세척|씻|분해|닦|기름/ },
  },
  app: { label: "앱 · 설정", pattern: /앱(?:이|은|을|에|의|\s)|소프트웨어|설정|펌웨어|업데이트|연동|음성\s*(?:안내|비서|인식)|한국어|한글|메뉴|조작|초기\s*세팅|구독/ },
  size: {
    label: "크기 · 자리",
    pattern: /부피|자리를|자리가|공간|크기|큼직|높이|폭이|두께|두꺼|좁은\s*(?:집|방|곳|책상|조리대)|용량|사이즈|길이|접히지/,
    facets: { height: /높이/, holds: /용량/, space: /부피|자리|공간|크기|좁은|사이즈|접히지/ },
  },
  price: { label: "값", pattern: /가격|비싸|비싼|비쌉|고가|비용|유지비|예산|값이|\d+\s?만\s?원/ },
  perform: {
    label: "성능",
    pattern:
      /성능|흡입|빨아들|속도|화질|음질|통화|카펫|러그|머리카락|모서리|구석|밝기|어둡|흐릿|해상도|화소|정확도|인식|장애물|노이즈\s?캔슬링|저음|고음|프레임|주사율|발색|풍량|바람|화력|출력|기능|옵션|약하|약한|약해|부족|느리|제한/,
    facets: {
      carpet: /카펫|러그/,
      hair: /머리카락|털/,
      corner: /모서리|구석/,
      object: /장애물|인식|전선|양말/,
      bright: /밝기|어둡|흐릿|안시|루멘/,
      call: /통화|마이크/,
      quiet: /노이즈\s?캔슬링|차음/,
      sound: /음질|저음|고음/,
      picture: /화질|해상도|발색|주사율|화소/,
      speed: /속도|느리/,
      suction: /흡입/,
      wind: /풍량|바람/,
    },
  },
  etc: { label: "그 밖에", pattern: /./, facets: {} },
};

export const topicOf = (text: string): TopicId => TOPIC_IDS.find((id) => TOPICS[id].pattern.test(text)) ?? "etc";

/** 같은 이야기인지 가르는 이름 — 갈래 안에 갈래가 있는데 어디에도 들지 않으면 null (따로 견준다) */
export const facetOf = (topic: TopicId, text: string): string | null => {
  const facets = TOPICS[topic].facets;
  if (!facets) return topic;
  const hit = Object.entries(facets).find(([, pattern]) => pattern.test(text));
  return hit ? `${topic}-${hit[0]}` : null;
};
