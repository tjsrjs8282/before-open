// 견본 자료 — 실제 AI 답이 아니다. 이름은 모두 지어냈다(견본전자 · 보기가전 · 모형기술 …).
// GenRank.com API 와 같은 꼴로 만들어, 진짜 자료와 똑같이 뽑고 합치는 길을 지난다.
// 쓰이는 곳: API 키가 없을 때의 개발 화면과 화면 시험. 이 자료로 만든 화면에는 늘 견본이라는 띠가 붙는다.

import type { AiId } from "../lib/daman/ai.ts";
import type { Day } from "../lib/dates.ts";
import type { Answer, Model, QuestionResults } from "../lib/genrank/types.ts";

export const SAMPLE_WEEKS: readonly Day[] = ["2026-12-20", "2026-12-13", "2026-12-06"];

const MODELS: Record<AiId, Model> = {
  chatgpt: { model_id: "sample/gpt", name: "ChatGPT", provider: "sample" },
  "naver-briefing": { model_id: "sample/naver-briefing", name: "네이버 AI 브리핑", provider: "sample" },
  claude: { model_id: "sample/claude", name: "Claude", provider: "sample" },
  gemini: { model_id: "sample/gemini", name: "Gemini", provider: "sample" },
  "google-overview": { model_id: "sample/ai-overview", name: "구글 AI 개요", provider: "sample" },
  "naver-tab": { model_id: "sample/ai-tab", name: "네이버 AI탭", provider: "sample" },
};

const SHORT: Record<string, AiId> = { G: "chatgpt", B: "naver-briefing", C: "claude", M: "gemini", O: "google-overview", T: "naver-tab" };

interface Product {
  name: string;
  good: string;
  /** 권한 곳과 주 — 'G012 C02' 는 ChatGPT 가 세 주 모두, Claude 가 첫째와 셋째 주에 권했다는 뜻 */
  by: string;
  /** [말한 곳과 주, 말] */
  buts: [string, string][];
}

interface Sample {
  question: string;
  text: string;
  checks: string[];
  /** 제품을 가리지 않고 한 말 */
  common?: string;
  products: Product[];
}

const SAMPLES: Sample[] = [
  {
    question: "home-vacuums-best-robot-vacuum",
    text: "물걸레까지 되는 올인원 로봇청소기 추천해 줘",
    common: "로봇청소기는 문턱이 2cm를 넘으면 넘지 못할 수 있습니다.",
    checks: ["구매 전에는 문턱 높이와 도크를 둘 자리를 꼭 확인하세요.", "걸레 세제와 먼지봉투 값이 한 해에 얼마인지 살펴보세요.", "급배수형은 싱크대 배관에 연결할 수 있는지 미리 점검하세요."],
    products: [
      {
        name: "견본전자 클린봇 R10 Ultra",
        good: "뜨거운 물로 걸레를 빨고 말리는 일까지 스스로 합니다.",
        by: "G012 C012 M012 O01 B02 T01",
        buts: [
          ["G01", "카펫 먼지 흡입은 약하다는 시험이 있어 카펫이 많다면 다른 모델을 권합니다."],
          ["M012", "도크 높이가 47cm라 싱크대 아래에는 들어가지 않습니다."],
          ["O0", "걸레를 말리는 동안 소음이 두 시간 넘게 이어집니다."],
          ["B0", "먼지봉투와 전용 세제 같은 소모품 비용이 해마다 듭니다."],
          ["T1", "긴 머리카락이 솔에 감겨 한 달에 한 번은 손으로 떼어 내야 합니다."],
          ["C2", "초기 가격이 높은 편입니다."],
        ],
      },
      {
        name: "보기가전 스윕 S7 Max",
        good: "얇아서 침대 밑까지 들어갑니다.",
        by: "G012 C01 M0 O012",
        buts: [
          ["G0", "물통이 작아 집이 넓으면 도중에 물을 채워야 합니다."],
          ["O01", "앱 한국어가 어색해 구역 설정이 번거롭습니다."],
        ],
      },
      { name: "가나다 구석봇 C5", good: "모서리까지 솔이 닿습니다.", by: "G012 C1 M02", buts: [] },
      {
        name: "모형기술 닦이 M3",
        good: "값에 비해 물걸레 힘이 좋습니다.",
        by: "C012 M01 T012",
        buts: [
          ["M0", "문턱이 2cm를 넘으면 넘지 못합니다."],
          ["T02", "수리를 맡기면 2주 넘게 걸린다는 후기가 있어 A/S는 아쉽습니다."],
          ["T1", "장애물 인식이 약해 양말이나 전선에 걸릴 수 있습니다."],
        ],
      },
    ],
  },
  {
    question: "home-vacuums-best-cordless-stick",
    text: "흡입력 좋은 무선청소기 추천해 줘",
    checks: ["배터리를 따로 살 수 있는지, 값은 얼마인지 확인하세요."],
    products: [
      {
        name: "보기가전 스톰 V7",
        good: "원룸은 한 번 충전으로 다 돌고도 남습니다.",
        by: "G012 C01 M012 O0 B01",
        buts: [
          ["G02", "본체 무게가 2.9kg이라 오래 들면 손목이 아플 수 있습니다."],
          ["M01", "강한 모드에서는 사용 시간이 8분 남짓으로 짧습니다."],
          ["O0", "먼지통이 작아 자주 비워야 합니다."],
        ],
      },
      { name: "예시하우스 에어로 A2", good: "가볍고 소리가 작습니다.", by: "C012 M0 T01", buts: [["M0", "카펫에 박힌 먼지는 잘 빨아들이지 못합니다."], ["T0", "거치대를 벽에 뚫어 설치해야 합니다."]] },
    ],
  },
  {
    question: "electronics-audio-best-general",
    text: "무선 이어폰 추천해 줘",
    checks: ["쓰는 휴대폰이 고음질 코덱을 지원하는지 확인하세요."],
    products: [
      {
        name: "모형기술 이어 X5 Pro",
        good: "지하철 소리가 거의 들리지 않습니다.",
        by: "G012 C012 M012 O012 B012 T0",
        buts: [
          ["O012", "귀가 작은 사람은 오래 끼면 통증이 있을 수 있습니다."],
          ["G1", "안드로이드 휴대폰에서는 기능 절반이 되지 않습니다."],
          ["M0", "바람이 불면 통화 음질이 떨어집니다."],
          ["B0", "배터리를 갈 수 없어 2년쯤 지나면 사용 시간이 줄어듭니다."],
        ],
      },
      { name: "견본전자 버즈 라이트 2", good: "값에 비해 저음이 넉넉합니다.", by: "G01 C0 O01", buts: [["O0", "노이즈 캔슬링이 약해 비행기에서는 부족합니다."]] },
    ],
  },
  {
    question: "noise-cancelling-headphones-available-ko",
    text: "가장 좋은 노이즈 캔슬링 헤드폰은?",
    checks: ["안경을 쓴다면 안경다리가 눌리지 않는지 살펴보세요."],
    products: [
      {
        name: "예시하우스 콰이어트 Q900",
        good: "비행기에서도 조용합니다.",
        by: "G012 C012 M012 O01",
        buts: [
          ["G0", "접히지 않아 가방에서 자리를 많이 차지합니다."],
          ["M02", "여름에는 귀에 땀이 찹니다. 다만 통풍이 되지 않아 오래 쓰기 답답합니다."],
          ["O1", "가격이 높은 편이라 부담이 될 수 있습니다."],
        ],
      },
    ],
  },
  {
    question: "electronics-computers-best-general",
    text: "대학생 노트북 추천해 줘",
    checks: ["메모리를 나중에 늘릴 수 있는지 확인하세요."],
    products: [
      {
        name: "견본전자 북 14 Air",
        good: "가볍고 하루 종일 켜 둘 수 있습니다.",
        by: "G012 C012 M01 B012 T012",
        buts: [
          ["M0", "USB 단자가 두 개뿐이라 마우스와 충전기를 같이 꽂으면 남는 자리가 없습니다."],
          ["B12", "메모리가 메인보드에 붙어 있어 나중에 늘릴 수 없습니다."],
          ["T0", "화면 밝기가 낮아 창가에서는 어둡게 보입니다."],
        ],
      },
      { name: "보기가전 게임북 G16", good: "최신 게임이 부드럽게 돌아갑니다.", by: "G01 M012 O0", buts: [["M01", "게임을 하면 팬 소음이 큽니다."], ["G0", "어댑터까지 3.4kg이라 들고 다니기에는 무겁습니다."], ["O0", "배터리가 3시간을 넘기지 못합니다."]] },
    ],
  },
  {
    question: "electronics-tvs-best-general-3",
    text: "가성비 좋은 사무용 모니터 추천해 줘",
    checks: ["책상 깊이가 60cm는 되는지 재 보세요."],
    products: [{ name: "가나다 뷰 27Q", good: "글자가 또렷합니다.", by: "G012 C01 M0 O01", buts: [["O0", "받침대 높이 조절이 되지 않습니다."], ["G1", "스피커가 없어 소리를 들으려면 따로 구매해야 합니다."]] }],
  },
  {
    question: "home-furniture-best-office-chair",
    text: "허리에 좋은 사무용 의자 추천해 줘",
    checks: ["키와 체중에 맞는 크기인지 확인하세요.", "앉아 보고 사기 어렵다면 반품 조건을 확인하세요.", "바퀴가 마루에 자국을 남기지 않는지 살펴보세요."],
    products: [
      {
        name: "예시하우스 허리 T80 블랙 에디션 헤드레스트 포함형",
        good: "허리 받침이 움직임을 따라옵니다.",
        by: "G012 C012 M012 O012 B01 T01",
        buts: [
          ["C0", "좌판이 단단해 처음 몇 주는 엉덩이가 배길 수 있습니다."],
          ["M1", "키가 160cm보다 작으면 발이 바닥에 닿지 않을 수 있습니다."],
        ],
      },
    ],
  },
  {
    question: "home-appliances-small-best-air-fryer",
    text: "대용량 에어프라이어 추천해 줘",
    checks: ["뒷벽에서 10cm는 띄울 자리가 있는지 확인하세요."],
    products: [
      {
        name: "보기가전 오븐프라이 12L",
        good: "통닭이 한 번에 들어갑니다.",
        by: "G012 C01 M012 B012",
        buts: [
          ["G0", "바닥 망의 코팅이 벗겨진다는 후기가 있습니다."],
          ["M01", "기름이 유리문 안쪽에 튀어 세척이 번거롭습니다."],
          ["B2", "크기가 커서 좁은 조리대에는 올리기 어렵습니다."],
        ],
      },
    ],
  },
  {
    question: "home-coffee-machines-best-fully-automatic",
    text: "관리 쉬운 전자동 커피머신 추천해 줘",
    checks: ["석회 제거제를 얼마나 자주 넣어야 하는지 확인하세요."],
    products: [
      {
        name: "모형기술 바리스타 E3",
        good: "단추 하나로 라테까지 나옵니다.",
        by: "G01 C012 M012 O012",
        buts: [
          ["O01", "우유 관을 쓸 때마다 분해해 씻어야 해 번거롭습니다."],
          ["M0", "원두를 가는 소리가 커서 이른 아침에는 부담스럽습니다."],
        ],
      },
    ],
  },
  {
    question: "power-banks-ko",
    text: "가장 좋은 보조배터리는?",
    checks: ["비행기에 실을 수 있는 100Wh 이하인지 확인하세요."],
    products: [{ name: "가나다 파워 20K", good: "노트북도 충전됩니다.", by: "G012 C012 M0 T012", buts: [["T01", "무게가 480g이라 주머니에 넣고 다니기에는 무겁습니다."], ["M0", "빠른 충전을 하면 겉면이 뜨거워집니다."]] }],
  },
  {
    question: "electronics-peripherals-best-general-2",
    text: "기계식 키보드 입문용 추천해 줘",
    checks: [],
    products: [{ name: "견본전자 타건 K87", good: "눌리는 느낌이 또렷합니다.", by: "G01 C01 M01", buts: [["M0", "청축은 소음이 커서 사무실에서는 쓰기 어렵습니다."]] }],
  },
  {
    question: "electronics-projectors-best-general",
    text: "자취방에서 쓰기 좋은 빔프로젝터 추천해 줘",
    checks: ["벽까지 거리가 얼마나 되는지 재 보세요."],
    products: [
      {
        name: "보기가전 시네마 미니 2",
        good: "천장에도 비출 수 있습니다.",
        by: "G012 C012 M012 O012 T01",
        buts: [
          ["G01", "밝기가 400안시라 낮에는 커튼을 쳐도 흐릿합니다."],
          ["O0", "팬 소음이 있어 조용한 장면에서는 거슬립니다."],
          ["M0", "내장 배터리가 없어 콘센트 옆에서만 쓸 수 있습니다."],
          ["T1", "일부 영상 앱은 정식으로 지원하지 않습니다."],
        ],
      },
    ],
  },
  {
    question: "home-air-best-humidity",
    text: "제습기 어디 브랜드가 좋아?",
    checks: ["물통을 비우러 가는 길이 멀지 않은지 살펴보세요."],
    products: [{ name: "모형기술 보송 D16", good: "빨래가 반나절이면 마릅니다.", by: "G012 M012 O01 B012", buts: [["M02", "뒤로 뜨거운 바람이 나와 여름에는 방 온도가 오릅니다."], ["O0", "꽉 찬 물통이 무거워 옮기기 힘듭니다."]] }],
  },
  {
    question: "home-cookware-best-frying-pan-2",
    text: "코팅 오래가는 프라이팬 추천해 줘",
    checks: ["인덕션에서 쓸 수 있는지 확인하세요."],
    products: [{ name: "예시하우스 단단팬 28", good: "달걀이 미끄러지듯 떨어집니다.", by: "G01 C012 B012 T0", buts: [["B01", "센 불에 빈 팬을 올리면 코팅 수명이 크게 줄어듭니다."], ["T0", "바닥이 두꺼워 한 손으로 들기에는 무겁습니다."]] }],
  },
];

const parse = (code: string): Map<AiId, Set<number>> =>
  new Map(
    code
      .split(/\s+/)
      .filter(Boolean)
      .map((c) => [SHORT[c[0]!]!, new Set([...c.slice(1)].map(Number))]),
  );

interface Told {
  name: string;
  good: string;
  buts: string[];
}

/** 여섯 AI 의 답 꼴 — 실제 답을 읽어 보고 본떴다 */
const WRITE: Record<AiId, (told: Told[], checks: string[], common?: string) => string> = {
  chatgpt: (told, checks) =>
    [
      `조건이 평범하다면 **${told[0]!.name}**부터 보세요.`,
      "",
      "| 추천 | 대략적인 가격 | 잘 맞는 경우 | 참고할 점 |",
      "|---|---:|---|---|",
      ...told.map((t, i) => `| ${["균형형", "가성비", "상위형"][i % 3]}: **${t.name}** | 약 ${20 + i * 15}만 원 | ${t.good} | ${t.buts.join(" ")} |`),
      "",
      `가격은 판매처와 시점에 따라 달라질 수 있어요. ${checks[0] ?? ""}`,
    ].join("\n"),
  claude: (told, checks) =>
    [
      "예산별로 나눠 추천해 드릴게요.",
      "",
      ...told.map((t, i) => `${i + 1}. **${t.name}**: ${t.good}${t.buts.map((b) => ` 다만 ${b}`).join("")}`),
      "",
      "**고르는 기준**",
      ...checks.slice(0, 2).map((c) => `- ${c}`),
    ].join("\n"),
  gemini: (told, checks, common) =>
    [
      ...(common ? [common, ""] : []),
      ...told.flatMap((t, i) => [`### ${i + 1}. ${t.name}`, `* **특징:** ${t.good}`, ...t.buts.map((b) => `* **단점:** ${b}`), ""]),
      "### 구매 전 체크포인트",
      ...checks.map((c) => `* ${c}`),
    ].join("\n"),
  "google-overview": (told) =>
    told.flatMap((t) => [`${t.name} : 많이 찾는 모델입니다.`, `강점: ${t.good} [1]`, ...(t.buts.length ? [`아쉬운 점: ${t.buts.join(" ")} [1, 2]`] : [])]).join("\n"),
  "naver-briefing": (told, checks) =>
    [
      "## 추천 제품",
      ...told.flatMap((t) => [`**${t.name}**`, `- ${t.good} [1]`, ...t.buts.map((b) => `- 다만 ${b} [1, 3]`)]),
      ...(checks.length ? ["", "## 구매 전 체크리스트", ...checks.map((c) => `- ${c}`)] : []),
    ].join("\n"),
  "naver-tab": (told) => [...told.flatMap((t) => [`**${t.name}**`, `- ${t.good} [1, 2]`, ...t.buts.map((b) => `- 하지만 ${b} [2]`), ""]), "AI 답변은 부정확할 수 있습니다."].join("\n"),
};

const slugOf = (name: string): string => `sample-${name.toLowerCase().replace(/[^0-9a-z가-힣]+/g, "-")}`;

export const sampleResults = (week: number): QuestionResults[] =>
  SAMPLES.map((s) => {
    const responses: Answer[] = [];
    for (const ai of Object.keys(MODELS) as AiId[]) {
      const told = s.products
        .filter((p) => parse(p.by).get(ai)?.has(week))
        .map((p) => ({ name: p.name, good: p.good, buts: p.buts.filter(([by]) => parse(by).get(ai)?.has(week)).map(([, text]) => text) }));
      const model = MODELS[ai];
      responses.push({
        model_id: model.model_id,
        measured_at: `${SAMPLE_WEEKS[week]}T03:00:00Z`,
        response_text: told.length ? WRITE[ai](told, s.checks, s.common) : "",
        entities: told.map((t) => ({ slug: slugOf(t.name), name: t.name })),
        status: told.length ? "ok" : "empty",
      });
    }
    return { question: { slug: s.question, text: s.text, categories: [] }, week_start: SAMPLE_WEEKS[week]!, models: Object.values(MODELS), responses };
  });
