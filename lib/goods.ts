// 다루는 물건 — 택배로 오고, 오래 쓰고, 뜯기 전에 고민하는 것만 고른다.
// 약 · 건강기능식품 · 먹을 것은 넣지 않는다(반품 규칙과 책임이 다르다). 설치 기사가 오는 큰 가전도 뺐다.
// 차례가 곧 받는 차례다: 하루 몫이 모자라면 위에서부터 채운다.

export interface Goods {
  key: string;
  name: string;
  group: GroupId;
  /** 답이 이 물건을 부르는 말 — 한 제품이 아니라 물건 모두를 두고 한 말을 가려낸다 */
  called: readonly string[];
  /** GenRank.com 의 질문 — 한 물건을 두세 가지로 묻는다 */
  questions: readonly string[];
}

export const GROUPS = {
  clean: "청소",
  sound: "소리",
  computer: "컴퓨터",
  carry: "들고 다니는 것",
  kitchen: "부엌",
  rest: "앉고 눕는 것",
  air: "공기와 빛",
  view: "찍고 보는 것",
  bath: "욕실과 문",
  outdoor: "공구와 캠핑",
} as const;
export type GroupId = keyof typeof GROUPS;

export const GOODS: readonly Goods[] = [
  { key: "robot-vacuum", name: "로봇청소기", group: "clean", called: ["로봇청소기", "로봇 청소기", "올인원 제품"], questions: ["home-vacuums-best-robot-vacuum"] },
  { key: "stick-vacuum", name: "무선청소기", group: "clean", called: ["무선청소기", "무선 청소기", "스틱 청소기", "청소기"], questions: ["home-vacuums-best-cordless-stick", "budget-friendly-vacuum-cleaners-ko"] },
  { key: "earphones", name: "무선 이어폰", group: "sound", called: ["이어폰", "무선 이어폰"], questions: ["electronics-audio-best-general", "electronics-audio-best-general-2"] },
  { key: "headphones", name: "노이즈 캔슬링 헤드폰", group: "sound", called: ["헤드폰", "헤드셋"], questions: ["noise-cancelling-headphones-available-ko"] },
  { key: "laptop", name: "노트북", group: "computer", called: ["노트북"], questions: ["electronics-computers-best-general", "budget-laptops-strong-performance-ko", "electronics-computers-best-general-2"] },
  { key: "monitor", name: "모니터", group: "computer", called: ["모니터"], questions: ["electronics-tvs-best-general-3", "electronics-gaming-best-general"] },
  { key: "office-chair", name: "사무용 의자", group: "rest", called: ["의자", "사무용 의자"], questions: ["home-furniture-best-office-chair"] },
  { key: "air-fryer", name: "에어프라이어", group: "kitchen", called: ["에어프라이어"], questions: ["home-appliances-small-best-air-fryer", "home-appliances-small-transactional-air-fryer"] },
  { key: "coffee-machine", name: "커피머신", group: "kitchen", called: ["커피머신", "커피 머신", "전자동 머신", "캡슐 머신"], questions: ["home-coffee-machines-best-fully-automatic", "coffee-machines-overall-ko", "budget-coffee-machines-ko"] },
  { key: "power-bank", name: "보조배터리", group: "carry", called: ["보조배터리", "보조 배터리"], questions: ["power-banks-ko", "electronics-power-best-general", "chargers-power-banks-offer-value-ko"] },
  { key: "smartwatch", name: "스마트워치", group: "carry", called: ["스마트워치", "스마트 워치", "스마트밴드"], questions: ["electronics-wearables-best-general", "electronics-wearables-best-general-3", "electronics-wearables-best-general-4"] },
  { key: "keyboard", name: "키보드와 마우스", group: "computer", called: ["키보드", "마우스"], questions: ["electronics-peripherals-best-general-2", "keyboards-mice-gaming-ko", "budget-keyboards-mice-offer-value-ko"] },
  { key: "projector", name: "빔프로젝터", group: "view", called: ["프로젝터", "빔프로젝터"], questions: ["electronics-projectors-best-general", "budget-projectors-ko", "portable-mini-projectors-camping-travel-ko"] },
  { key: "phone", name: "스마트폰", group: "carry", called: ["스마트폰", "휴대폰"], questions: ["electronics-phones-best-general-2", "electronics-phones-best-general-3", "smartphones-available-today-ko"] },
  { key: "bidet", name: "비데", group: "bath", called: ["비데"], questions: ["home-bidets-best-general", "home-bidets-best-general-3", "home-bidets-transactional-general"] },
  { key: "dehumidifier", name: "제습기", group: "air", called: ["제습기"], questions: ["home-air-best-humidity"] },
  { key: "air-purifier", name: "공기청정기", group: "air", called: ["공기청정기"], questions: ["air-purifiers-offer-value-money-ko"] },
  { key: "circulator", name: "서큘레이터", group: "air", called: ["서큘레이터", "선풍기"], questions: ["home-air-best-fan"] },
  { key: "food-disposer", name: "음식물처리기", group: "kitchen", called: ["음식물처리기", "음식물 처리기", "건조분쇄식", "건조 분쇄식", "미생물식"], questions: ["home-appliances-small-best-food-disposer"] },
  { key: "frying-pan", name: "프라이팬", group: "kitchen", called: ["프라이팬", "후라이팬", "코팅팬", "코팅 팬"], questions: ["home-cookware-best-frying-pan-2"] },
  { key: "topper", name: "토퍼", group: "rest", called: ["토퍼"], questions: ["home-mattresses-best-topper"] },
  { key: "mattress", name: "매트리스", group: "rest", called: ["매트리스"], questions: ["mattresses-overall-ko", "affordable-mattresses-ko"] },
  { key: "pillow", name: "베개", group: "rest", called: ["베개"], questions: ["home-bedding-best-pillow"] },
  { key: "e-reader", name: "전자책 리더기", group: "carry", called: ["전자책 리더기", "이북리더기", "리더기"], questions: ["e-readers-overall-ko", "budget-e-readers-ko", "e-readers-pdfs-note-taking-ko"] },
  { key: "speaker", name: "블루투스 스피커", group: "sound", called: ["스피커"], questions: ["electronics-speakers-best-general", "speakers-offer-sound-price-ko"] },
  { key: "soundbar", name: "사운드바", group: "sound", called: ["사운드바"], questions: ["soundbars-home-theater-setups-ko"] },
  { key: "printer", name: "프린터", group: "computer", called: ["프린터", "복합기", "잉크젯", "레이저 프린터"], questions: ["printers-overall-ko", "all-one-printers-home-offices-ko", "printers-have-lowest-ink-running-costs-ko"] },
  { key: "router", name: "와이파이 공유기", group: "computer", called: ["공유기", "증폭기", "와이파이"], questions: ["wi-fi-routers-overall-ko", "budget-friendly-wi-fi-routers-ko", "electronics-networking-best-general"] },
  { key: "camera", name: "카메라", group: "view", called: ["카메라"], questions: ["beginner-cameras-learning-photography-ko", "electronics-cameras-best-general-2"] },
  { key: "action-cam", name: "액션캠", group: "view", called: ["액션캠", "액션 카메라"], questions: ["action-cameras-vlogging-sports-ko"] },
  { key: "drone", name: "드론", group: "view", called: ["드론"], questions: ["electronics-drones-best-general"] },
  { key: "external-ssd", name: "외장 SSD", group: "computer", called: ["외장 SSD", "외장하드", "외장 하드", "SSD", "HDD"], questions: ["reliable-external-ssds-hard-drives-ko"] },
  { key: "door-lock", name: "도어락", group: "bath", called: ["도어락"], questions: ["electronics-smarthome-best-general-3"] },
  { key: "shower-head", name: "샤워기", group: "bath", called: ["샤워기", "필터 샤워기", "샤워기 필터"], questions: ["home-bath-fixtures-best-general-2", "home-bath-fixtures-best-general-3"] },
  { key: "drill", name: "전동 드릴", group: "outdoor", called: ["드릴", "전동 드릴"], questions: ["home-tools-best-cordless-drill", "home-tools-best-cordless-drill-2"] },
  { key: "camp-grill", name: "캠핑 그릴과 화로대", group: "outdoor", called: ["그릴", "화로대", "그리들"], questions: ["home-grills-best-griddle", "home-grills-best-gas-grill", "home-grills-best-charcoal-grill-2"] },
  { key: "tumbler", name: "텀블러", group: "carry", called: ["텀블러"], questions: ["home-tableware-best-tumbler"] },
  { key: "knife", name: "주방칼", group: "kitchen", called: ["주방칼", "식칼", "칼"], questions: ["home-cookware-best-kitchen-knife"] },
  { key: "pot", name: "냄비", group: "kitchen", called: ["냄비"], questions: ["home-cookware-transactional-stainless-cookware"] },
  { key: "mood-light", name: "무드등", group: "air", called: ["무드등", "조명"], questions: ["home-lighting-best-mood-light"] },
  { key: "gap-storage", name: "틈새 수납장", group: "rest", called: ["수납장"], questions: ["home-storage-best-gap-storage"] },
  { key: "plant-grower", name: "식물재배기", group: "air", called: ["식물재배기", "재배기"], questions: ["home-garden-best-indoor-gardening"] },
];

export const QUESTIONS: readonly string[] = GOODS.flatMap((g) => g.questions);

const byQuestion = new Map(GOODS.flatMap((g) => g.questions.map((q) => [q, g] as const)));
export const goodsOf = (question: string): Goods | undefined => byQuestion.get(question);
export const goodsByKey = (key: string): Goods | undefined => GOODS.find((g) => g.key === key);
