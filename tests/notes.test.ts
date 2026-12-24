import { describe, expect, it } from "vitest";
import { aiOf } from "@/lib/daman/ai";
import { echoes } from "@/lib/daman/alike";
import { createMatcher } from "@/lib/daman/match";
import { readAnswer } from "@/lib/daman/notes";
import { type Label, pick } from "@/lib/daman/pick";
import { blocksOf, plain, sentencesOf } from "@/lib/daman/text";
import { facetOf, facetsIn, topicOf, touches } from "@/lib/daman/topics";
import type { Answer } from "@/lib/genrank/types";

const R10 = { slug: "gyeonbon-r10-pro-ultra", name: "견본전자 R10 Pro Ultra" };
const R10S = { slug: "gyeonbon-r10s", name: "견본전자 R10S" };
const V7 = { slug: "bogi-v7", name: "보기가전 스톰 V7" };
const H3 = { slug: "yesi-h3", name: "예시하우스 H3 (YS-H3-WH)" };

const answer = (response_text: string, entities = [R10, V7, H3]): Answer => ({
  model_id: "x",
  measured_at: "2026-12-20T00:00:00Z",
  response_text,
  entities,
  status: "ok",
});
const buts = (text: string, entities?: (typeof R10)[]) => readAnswer(answer(text, entities), ["로봇청소기", "로봇 청소기"]).notes.filter((n) => n.kind === "but").map((n) => [n.entity, n.quote]);
const checks = (text: string) => readAnswer(answer(text), ["로봇청소기", "로봇 청소기"]).notes.filter((n) => n.kind === "check").map((n) => [n.entity, n.quote]);

describe("글 다듬기", () => {
  it("각주 · 주소 · 꾸밈만 걷고 글자는 그대로 둔다", () => {
    expect(plain("**소음**이 큽니다.[1][2, 3] (price.example.com)")).toBe("소음이 큽니다.");
    expect(plain("무게는 3.2kg입니다 ([견본몰](https://shop.example.com/a?b=1)).")).toBe("무게는 3.2kg입니다.");
    expect(plain("[견본 리뷰](https://a.example.com/x)에 따르면 조용합니다")).toBe("견본 리뷰에 따르면 조용합니다");
    expect(plain("[강조 표시 시작]가볍습니다[강조 표시 끝] _M7EmaAbCd--12fQ4_31")).toBe("가볍습니다");
  });

  it("문장으로 나눈다 — 소수점과 붙여 쓴 글", () => {
    expect(sentencesOf("무게는 3.2kg입니다. 다만 소음이 큽니다.")).toEqual(["무게는 3.2kg입니다.", "다만 소음이 큽니다."]);
    expect(sentencesOf("흡입력이 좋습니다.다만 무겁습니다.")).toEqual(["흡입력이 좋습니다.", "다만 무겁습니다."]);
    expect(sentencesOf("“조용하다.” 는 평이 많습니다")).toEqual(["“조용하다.”", "는 평이 많습니다"]);
  });

  it("표는 머리와 칸으로, 굵은 줄은 제목으로", () => {
    const b = blocksOf("| 추천 | 참고할 점 |\n|---|---|\n| 견본 A | 무겁습니다 |\n\n**1. 견본 B**\n- 특징: 가벼움");
    expect(b[0]).toEqual({ kind: "row", table: 1, heads: ["추천", "참고할 점"], cells: ["견본 A", "무겁습니다"] });
    expect(b[1]).toMatchObject({ kind: "heading", text: "견본 B" });
    expect(b[2]).toMatchObject({ kind: "line", bullet: true, text: "특징: 가벼움" });
  });
});

describe("제품 짝짓기", () => {
  it("띄어쓰기 · 괄호 · 브랜드 없이 적어도 찾는다", () => {
    const m = createMatcher([R10, H3]);
    expect(m.find("견본전자 R10 ProUltra는").map((h) => h.slug)).toEqual([R10.slug]);
    expect(m.find("R10 Pro Ultra 는").map((h) => h.slug)).toEqual([R10.slug]);
    expect(m.find("예시하우스 H3 은").map((h) => h.slug)).toEqual([H3.slug]);
  });

  it("긴 이름이 짧은 이름을 이긴다 · 숫자가 이어지면 다른 제품이다", () => {
    const m = createMatcher([{ slug: "s10", name: "견본전자 S10" }, { slug: "s10-ultra", name: "견본전자 S10 Ultra" }]);
    expect(m.find("견본전자 S10 Ultra와 견본전자 S10").map((h) => h.slug)).toEqual(["s10-ultra", "s10"]);
    expect(m.find("견본전자 S100 은 다릅니다")).toEqual([]);
  });

  it("브랜드를 다르게 적어도 같게 본다 — 이름 쪽이든 답 쪽이든", () => {
    const finds = (name: string, text: string) => createMatcher([{ slug: "d", name }]).find(text).map((h) => text.slice(h.start, h.end));
    expect(finds("Dreame L40s Pro Ultra", "드리미 L40s Pro Ultra는 …")).toEqual(["드리미 L40s Pro Ultra"]);
    expect(finds("삼성 견본 버즈4", "삼성전자 견본 버즈4는 …")).toEqual(["삼성전자 견본 버즈4"]);
    expect(finds("소니 WF-1000", "귀에는 Sony WF-1000이 …")).toEqual(["Sony WF-1000"]);
  });

  it("이름이 더 이어지면 다른 제품이다", () => {
    const m = createMatcher([{ slug: "s10", name: "견본전자 S10" }]);
    for (const text of ["견본전자 S10 Ultra", "견본전자 S10S", "견본전자 S10+", "견본전자 S10 프로는"]) expect([text, m.find(text)]).toEqual([text, []]);
    expect(m.find("견본전자 S10은").map((h) => h.slug)).toEqual(["s10"]);
  });
});

describe("문장 고르기", () => {
  const q = (s: string, label: Label | null = null) => pick(s, label)?.quote ?? null;
  const k = (s: string, label: Label | null = null) => pick(s, label)?.kind ?? null;

  it("'다만' 뒤의 말을 글자 그대로 남긴다", () => {
    expect(q("다만, 카펫 먼지 흡입은 약하다는 시험이 있어 카펫이 많다면 다른 모델을 권해요.")).toBe("카펫 먼지 흡입은 약하다는 시험이 있어 카펫이 많다면 다른 모델을 권해요.");
    expect(q("단, 물통이 작아 하루에 한 번은 비워야 합니다.")).toBe("물통이 작아 하루에 한 번은 비워야 합니다.");
  });

  it("앞이 칭찬이면 뒤 절만 남기고 덜어 냈다고 적는다", () => {
    expect(pick("흡입력은 뛰어나지만, 무게가 있어 오래 들면 손목이 아플 수 있습니다.", null)).toMatchObject({
      quote: "무게가 있어 오래 들면 손목이 아플 수 있습니다.",
      cut: true,
      kind: "but",
    });
  });

  it("겉만 나쁜 말은 받지 않는다", () => {
    for (const s of [
      "소음이 적어 밤에도 부담 없이 쓸 수 있습니다.",
      "무겁지 않아 한 손으로도 편합니다.",
      "하지만 가격이 비싸지 않아 첫 제품으로 좋습니다.",
      "물통을 자주 비우는 번거로움이 적습니다.",
      "기존 모델의 단점을 보완했습니다.",
      "소음을 크게 줄인 모터가 들어 있습니다.",
      "예약하면 시간을 절약하는 기능이 편합니다.",
      "요약하면 이 제품이 가장 균형 잡힌 선택입니다.",
      "달걀이 미끄러지듯 떨어집니다.",
      "소음 걱정이 없고 끊김도 없습니다.",
      "다만 그만큼 흡입력이 뛰어납니다.",
      "온수 세척을 원한다면 살펴볼 만해요.",
    ])
      expect([s, q(s)]).toEqual([s, null]);
  });

  it("값이 바뀐다는 말과 AI 안내는 받지 않는다", () => {
    for (const s of [
      "다만 가격은 판매처와 시점에 따라 달라질 수 있습니다.",
      "단, 할인 여부에 따라 가격이 바뀔 수 있으니 구매 시점에 확인하세요.",
      "AI가 생성한 답변으로 정확하지 않을 수 있습니다.",
      "예산을 알려 주시면 더 좁혀 드릴게요.",
      "소음이 어느 정도면 괜찮으신가요?",
    ])
      expect([s, q(s)]).toEqual([s, null]);
  });

  it("확인하라는 말은 따로 모은다", () => {
    expect(k("구매 전에는 문턱 높이와 도크를 둘 자리를 꼭 확인하세요.")).toBe("check");
    expect(k("소음이 큰 편이니 밤에 쓸지 확인하세요.")).toBe("but");
  });

  it("표의 '참고할 점' 칸은 서술어가 순해도 받는다", () => {
    expect(q("도크가 높아 둘 자리부터 재야 함", "note")).toBe("도크가 높아 둘 자리부터 재야 함");
    expect(q("없음", "note")).toBeNull();
    expect(q("-", "note")).toBeNull();
  });
});

describe("여섯 AI 의 꼴", () => {
  it("ChatGPT — 표의 '참고할 점'", () => {
    const text = [
      "집 구조가 평범하다면 **견본전자 R10 Pro Ultra**부터 보세요.",
      "",
      "| 추천 | 대략적인 가격 | 잘 맞는 경우 | 참고할 점 |",
      "|---|---:|---|---|",
      "| 균형형: **견본전자 R10 Pro Ultra** | 약 120만 원 | 손이 덜 가는 자동화를 원할 때 | 카펫 먼지 흡입은 약하다는 시험이 있어 카펫이 많다면 다른 모델을 권해요. ([price.example.com](https://price.example.com/1)) |",
      "| 가성비: **보기가전 스톰 V7** | 약 60만 원 | 원룸 | 물통이 작아 자주 채워야 해요. |",
      "",
      "가격은 판매처에 따라 달라질 수 있어요. 구매 전에는 문턱 높이, 러그 유무, 도크를 둘 자리를 꼭 확인하세요.",
    ].join("\n");
    expect(buts(text)).toEqual([
      [R10.slug, "카펫 먼지 흡입은 약하다는 시험이 있어 카펫이 많다면 다른 모델을 권해요."],
      [V7.slug, "물통이 작아 자주 채워야 해요."],
    ]);
    expect(checks(text)).toEqual([[null, "구매 전에는 문턱 높이, 러그 유무, 도크를 둘 자리를 꼭 확인하세요."]]);
  });

  it("화면에서 옮긴 표(탭)도 읽는다", () => {
    const text = "추천\t대략적인 가격\t참고할 점\n균형형: 견본전자 R10 Pro Ultra\t약 120만 원\t도크가 커서 자리를 많이 차지해요.";
    expect(buts(text)).toEqual([[R10.slug, "도크가 커서 자리를 많이 차지해요."]]);
  });

  it("Claude — '제품: 문장. 다만 …'", () => {
    const text = [
      "예산별로 나눠 추천해 드릴게요.",
      "",
      "**1. 60만 원대**",
      "- **보기가전 스톰 V7**: 먼지 비움과 걸레 세척을 다 합니다. 다만 앱 한국어가 어색하다는 후기가 있습니다.",
      "",
      "**2. 100만 원 이상**",
      "- **견본전자 R10 Pro Ultra**: 뜨거운 물로 걸레를 빱니다.",
      "",
      "**고르는 기준**",
      "- 문턱이 2cm를 넘으면 넘을 수 있는 높이를 확인하세요.",
      "- 도크 높이도 재 보는 것이 좋습니다.",
    ].join("\n");
    expect(buts(text)).toEqual([[V7.slug, "앱 한국어가 어색하다는 후기가 있습니다."]]);
    expect(checks(text)).toEqual([
      [null, "문턱이 2cm를 넘으면 넘을 수 있는 높이를 확인하세요."],
      [null, "도크 높이도 재 보는 것이 좋습니다."],
    ]);
  });

  it("Gemini — 제품이 제목이고 그 아래 '특징 · 단점'", () => {
    const text = [
      "### 1. 견본전자 R10 Pro Ultra",
      "* **특징:** 모서리까지 닦는 팔이 있습니다.",
      "* **단점:** 도크 높이가 47cm라 싱크대 아래에는 들어가지 않습니다.",
      "",
      "### 2. 보기가전 스톰 V7",
      "* **추천 이유:** 값에 비해 흡입력이 좋습니다. 하지만 배터리 사용 시간이 짧은 편입니다.",
      "",
      "### 구매 전 체크포인트",
      "* 소모품 값이 한 해에 얼마나 드는지 살펴보세요.",
    ].join("\n");
    expect(buts(text)).toEqual([
      [R10.slug, "도크 높이가 47cm라 싱크대 아래에는 들어가지 않습니다."],
      [V7.slug, "배터리 사용 시간이 짧은 편입니다."],
    ]);
    expect(checks(text)).toEqual([[null, "소모품 값이 한 해에 얼마나 드는지 살펴보세요."]]);
  });

  it("구글 AI 개요 — '제품 : 설명' 다음의 '아쉬운 점:'", () => {
    const text = [
      "견본전자 R10 Pro Ultra : 물걸레까지 되는 상위 모델입니다.",
      "강점: 자동 세척이 됩니다. [1]",
      "아쉬운 점: 가격대가 높고 도크가 큽니다. [1, 2]",
      "추천 대상: 손이 덜 가는 것을 바라는 집",
      "보기가전 스톰 V7 : 값이 착한 모델입니다.",
      "아쉬운 점: 소음이 있는 편입니다. _M7EmaAbCd--12fQ4_31",
    ].join("\n");
    expect(buts(text)).toEqual([
      [R10.slug, "가격대가 높고 도크가 큽니다."],
      [V7.slug, "소음이 있는 편입니다."],
    ]);
  });

  it("네이버 — 제품 줄 아래 글머리와 각주", () => {
    const text = [
      "## 추천 제품",
      "**견본전자 R10 Pro Ultra**",
      "- 걸레를 말려 냄새 걱정을 덜어 줍니다. [1]",
      "- 다만 물통을 자주 비워야 해 번거로울 수 있습니다. [1, 3]",
      "**예시하우스 H3**",
      "- 얇아서 가구 밑에 잘 들어갑니다. [2]",
      "",
      "AI 답변은 부정확할 수 있습니다.",
    ].join("\n");
    expect(buts(text)).toEqual([[R10.slug, "물통을 자주 비워야 해 번거로울 수 있습니다."]]);
  });

  it("표 — 머리에 무슨 말이 있든 금 위가 머리고, 칸 안의 줄바꿈에서 말이 갈린다", () => {
    expect(buts("| 제품 | 무게 | 단점 |\n|---|---|---|\n| 견본전자 R10 Pro Ultra | 4kg | 도크가 높아 둘 자리부터 재야 함<br>• 소모품 값이 비쌈 |")).toEqual([
      [R10.slug, "도크가 높아 둘 자리부터 재야 함"],
      [R10.slug, "소모품 값이 비쌈"],
    ]);
  });

  it("표 — 제품이 위에 늘어서 있어도 읽는다", () => {
    expect(buts("| 항목 | 견본전자 R10 Pro Ultra | 보기가전 스톰 V7 |\n|---|---|---|\n| 장점 | 자동 세척 | 가벼움 |\n| 단점 | 도크가 커서 자리를 차지함 | 물통이 작아 자주 채움 |")).toEqual([
      [R10.slug, "도크가 커서 자리를 차지함"],
      [V7.slug, "물통이 작아 자주 채움"],
    ]);
  });

  it("'참고할 점' 칸에 적힌 사양 자랑은 '다만'이 아니다", () => {
    const text = "추천\t가격\t참고할 점\n견본전자 R10 Pro Ultra\t169만 원\t흡입력 36,000Pa, 진동 물걸레를 갖췄어요. 스팀은 바닥이 아니라 도크에서 걸레에만 씁니다.\n보기가전 스톰 V7\t60만 원\t소음이 적어 단점이 거의 없음";
    expect(buts(text)).toEqual([[R10.slug, "스팀은 바닥이 아니라 도크에서 걸레에만 씁니다."]]);
  });

  it("굵은 제목으로 '장점' 과 '단점' 을 나눠도 주인을 잃지 않는다", () => {
    expect(buts("**견본전자 R10 Pro Ultra**\n**장점**\n- 자동 세척\n**단점**\n- 도크가 큼\n**보기가전 스톰 V7**\n**장점**\n- 가벼움\n**단점**\n- 물통이 작음")).toEqual([
      [R10.slug, "도크가 큼"],
      [V7.slug, "물통이 작음"],
    ]);
  });

  it("다음 문단이 '다만' 으로 시작하면 앞 문단의 제품 이야기다. 앞에 제품이 여럿이면 버린다", () => {
    expect(buts("하나만 고르면 견본전자 R10 Pro Ultra입니다.\n\n다만 도크가 커서 자리를 많이 차지합니다.")).toEqual([[R10.slug, "도크가 커서 자리를 많이 차지합니다."]]);
    expect(buts("견본전자 R10 Pro Ultra와 보기가전 스톰 V7이 많이 권해집니다.\n\n다만 도크가 커서 자리를 많이 차지합니다.")).toEqual([]);
  });

  it("표시 없이 온 글 — '구매 전 체크포인트' 아래는 앞 제품 이야기가 아니다", () => {
    const text = "보기가전 스톰 V7 : 값이 착한 모델입니다.\n구매 전 체크포인트\n스테이션 방식: 물통을 갈아 끼우는지 설치 공간부터 확인하세요.\n온수 세척을 원한다면 살펴볼 만해요.";
    expect(checks(text)).toEqual([[null, "스테이션 방식: 물통을 갈아 끼우는지 설치 공간부터 확인하세요."]]);
  });

  it("한 문장에 제품이 둘이면 남긴 절에 하나만 있을 때만 받는다", () => {
    expect(buts("견본전자 R10 Pro Ultra는 조용하지만, 보기가전 스톰 V7은 소음이 큰 편입니다.")).toEqual([[V7.slug, "보기가전 스톰 V7은 소음이 큰 편입니다."]]);
    expect(buts("다만 견본전자 R10 Pro Ultra와 보기가전 스톰 V7은 둘 다 무겁습니다.")).toEqual([]);
  });

  it("견주는 상대는 주인이 아니다", () => {
    const said = "견본전자 R10 Pro Ultra보다 소음이 큰 편입니다.";
    expect(buts(`### 보기가전 스톰 V7\n- 값이 쌉니다. 다만 ${said}`)).toEqual([[V7.slug, said]]);
    expect(buts(said)).toEqual([]);
    // '다만' 도 '단점' 도 없이 적힌 말은 스티커로 붙이지 않고, 소음 이야기를 했다는 것만 적어 둔다
    const read = readAnswer(answer(`### 보기가전 스톰 V7\n- ${said}`));
    expect(read.notes).toEqual([]);
    expect(read.near[V7.slug]).toContain("noise");
  });

  it("이름을 못 알아본 제품의 말은 누구에게도 붙이지 않는다", () => {
    const lost = "앱이 자꾸 끊겨 불편합니다.";
    for (const text of [
      `- 보기가전 스톰 V7: 가볍습니다.\n- 이름모를 X20: 저렴합니다. 다만 ${lost}`,
      `### 1. 보기가전 스톰 V7\n- 가볍습니다.\n### 2. 이름모를 로얄\n- **단점:** ${lost}`,
      `보기가전 스톰 V7 : 가볍습니다.\n강점: 무게\n이름모를 로얄 : 값이 쌉니다.\n강점: 값\n아쉬운 점: ${lost}`,
      `1. 보기가전 스톰 V7\n   - 장점: 가벼움\n2. 이름모를 로얄\n   - 단점: ${lost}`,
      `| 제품 | 단점 |\n|---|---|\n| 보기가전 스톰 V7 | - |\n| 이름모를 X20 | ${lost} |`,
      `### 보기가전 스톰 V7\n전작인 V5는 ${lost} 다만 ${lost}`,
      `보기가전 스톰 V7 Pro는 ${lost} 보기가전 스톰 V7S도 ${lost}`,
    ])
      expect([text, buts(text)]).toEqual([text, []]);
  });

  it("주인이 없는 말은 물건 전체를 두고 한 말일 때만 받는다", () => {
    expect(buts("로봇청소기는 문턱이 높으면 넘지 못할 수 있습니다. 다만 소음이 있습니다.\n\n- 보기가전 스톰 V7: 가볍습니다.\n\n소음이 큰 편이라 밤에는 쓰기 어렵습니다. 저가 제품은 앱이 불편합니다.")).toEqual([
      [null, "로봇청소기는 문턱이 높으면 넘지 못할 수 있습니다."],
      [null, "저가 제품은 앱이 불편합니다."],
    ]);
  });

  it("권한 이름을 나온 차례대로 돌려준다", () => {
    expect(readAnswer(answer("글")).named).toEqual([R10.slug, V7.slug, H3.slug]);
  });

  it("비슷한 이름끼리 섞이지 않는다", () => {
    const text = "- 견본전자 R10S: 작습니다. 다만 물걸레가 없습니다.\n- 견본전자 R10 Pro Ultra: 큽니다. 다만 비쌉니다, 두 배쯤.";
    expect(buts(text, [R10, R10S])).toEqual([
      [R10S.slug, "물걸레가 없습니다."],
      [R10.slug, "비쌉니다, 두 배쯤."],
    ]);
  });
});

describe("버린 말도 적어 둔다 — '하지 않았다' 고 잘못 말하지 않으려고", () => {
  const all = (text: string, entities?: (typeof R10)[]) => readAnswer(answer(text, entities), ["로봇청소기"]).near;
  /** 갈래 이름만 — 낱말을 적어 둔 것은 따로 본다 */
  const near = (text: string, entities?: (typeof R10)[]) => Object.fromEntries(Object.entries(all(text, entities)).map(([slug, ids]) => [slug, ids.filter((id) => !id.startsWith("~"))]));

  it("흠이 한마디도 없으면 비어 있다", () => {
    expect(near("### 보기가전 스톰 V7\n- 가볍고 조용합니다. 소음 걱정이 없습니다.")).toEqual({});
  });

  it("흠을 먼저 내주고 칭찬으로 끝난 말은 스티커로 붙이지 않지만, 말하지 않은 것으로 치지도 않는다", () => {
    for (const [text, id] of [
      ["가격대는 높지만 성능은 최고로 꼽힙니다.", "price"],
      ["초기 구매 비용은 캡슐이나 반자동보다 높지만, 원두 값이 싸서 오래 쓸수록 이득입니다.", "price"],
      ["건조 기능은 없지만 온수가 잘 나옵니다.", "perform-?"],
      ["LTE 전용이지만 화면이 큽니다.", "fit-wireless"],
      ["무게는 조금 나가지만 힘이 좋습니다.", "weight"],
    ] as const) {
      const line = `### 보기가전 스톰 V7\n- ${text}`;
      expect([text, buts(line)]).toEqual([text, []]);
      expect([text, near(line)[V7.slug] ?? []]).toEqual([text, expect.arrayContaining([id])]);
    }
    for (const text of ["유지비는 낮지만 소리도 작습니다.", "걱정이 없으나 값도 쌉니다.", "작지만 강한 힘을 냅니다."]) expect([text, near(`### 보기가전 스톰 V7\n- ${text}`)]).toEqual([text, {}]);
  });

  it("갈래로는 못 알아볼 말도 겹치는 낱말로 알아본다", () => {
    const [trace = ""] = all("### 보기가전 스톰 V7\n- 노즐이 플라스틱이라 스테인리스를 바란다면 아쉽습니다.")[V7.slug]!.filter((id) => id.startsWith("~"));
    expect(echoes(trace, "노즐 소재는 플라스틱입니다.")).toBe(true);
    expect(echoes(trace, "물통이 작아 자주 채웁니다.")).toBe(false);
    expect(echoes("noise", "소음이 큽니다.")).toBe(false);
  });

  it("물건 모두를 두고 한 말과, 누구 이야기인지 모르는 말을 나눈다", () => {
    expect(near("### 구매 전 체크포인트\n- 문턱이 높으면 로봇청소기가 넘지 못할 수 있습니다.")).toEqual({ "*": ["fit-sill"] });
    expect(near("- 이름모를 X20: 저렴합니다. 다만 소음이 큽니다.")).toEqual({ "?": ["noise"] });
  });

  it("값 이야기라 버린 '다만' 도, '단점' 칸에 적힌 순한 말도 흔적은 남긴다", () => {
    expect(near("### 보기가전 스톰 V7\n- 가볍습니다. 다만 가격은 판매처에 따라 달라질 수 있습니다.")).toHaveProperty(V7.slug);
    expect(near("### 보기가전 스톰 V7\n- **단점:** 색이 한 가지")).toHaveProperty(V7.slug);
  });

  it("나란히 적힌 제품에게는 모두 적는다", () => {
    const text = "* **보기가전 스톰 V7 / 예시하우스 H3** (8만 원대)\n  * **장점**: 가벼움\n  * **단점**: 소음이 큼";
    expect(Object.keys(near(text))).toEqual(expect.arrayContaining([V7.slug, H3.slug]));
    expect(buts(text)).toEqual([]);
  });

  it("글에서 이름을 찾지 못한 제품을 따로 적는다", () => {
    expect(readAnswer(answer("보기가전 스톰 V7을 권합니다.")).unread).toEqual([R10.slug, H3.slug]);
  });
});

describe("물건 모두를 두고 한 말", () => {
  const wide = (text: string) => readAnswer(answer(text), ["로봇청소기"]).notes.filter((n) => n.entity === null).map((n) => n.quote);

  it("이름을 부르지 않았을 뿐 어느 한 제품을 두고 한 말은 받지 않는다", () => {
    for (const s of ["약 2.4kg이라 들고 다니기에는 무거우니 확인하세요.", "검색 결과에서 높이가 확인되지 않아 구매 전에 문턱 높이를 확인하는 편이 좋습니다.", "이런 제품은 내구성에 한계가 있을 수 있습니다.", "물에 강한 로봇청소기는 아닙니다.", "샤오미 로봇청소기는 앱이 불편합니다."])
      expect([s, wide(s)]).toEqual([s, []]);
  });

  it("고르는 법으로 이르는 말은 받는다", () => {
    for (const s of ["저가 제품은 앱이 불편합니다.", "일부 제품은 표시된 흡입력이 서로 달라 비교하기 불편합니다.", "카펫이 많다면 로봇청소기는 흡입력이 부족할 수 있습니다."]) expect([s, wide(s)]).toEqual([s, [s]]);
  });
});

describe("실제 답을 읽다가 걸린 것", () => {
  const q = (s: string, label: Label | null = null) => pick(s, label)?.quote ?? null;

  it("낱말 속에 숨은 글자에 속지 않는다", () => {
    for (const s of ["다만 기능을 집약해 한 대로 끝납니다.", "다만 아파트에서 쓰기 좋습니다."]) expect([s, q(s)]).toEqual([s, null]);
    // '아쉽습니다' 속의 '쉽습니다' 는 칭찬이 아니다
    expect(q("화질은 좋습니다. 하지만 배터리가 아쉽습니다.".split(". ")[1]!)).toBe("배터리가 아쉽습니다.");
  });

  it("겉만 나쁜 말 — 모자라서 좋은 것들", () => {
    for (const s of ["다만 필터 지출이 거의 없습니다.", "다만 노즐 막힘(오래 두면 잉크가 마르는 일)이 없습니다.", "다만 자리는 적게 차지합니다.", "다만 비싼 제품과 차이를 모를 정도입니다."]) expect([s, q(s)]).toEqual([s, null]);
  });

  it("사람을 꾸미는 말은 그 사람의 사정이다", () => {
    expect(q("하지만 큰 제품의 가격이 부담스러운 입문자.")).toBeNull();
  });

  it("같은 값의 다른 제품을 두고 한 말은 버린다", () => {
    expect(q("더 싼 제품도 있지만, 소음이 큰 편입니다.")).toBeNull();
  });

  it("다른 만든 곳이나 영문 약자로 연 말은 그 제품의 것이 아니다", () => {
    const [GSB, GSR] = [{ slug: "gsb", name: "보기공구 KSB 120" }, { slug: "gsr", name: "보기공구 KSR 180" }];
    expect(buts("### 보기공구 KSB 120\n- 벽도 뚫습니다. 다만 KSR은 해머 기능이 없어 콘크리트가 힘듭니다.", [GSB, GSR])).toEqual([]);
    expect(buts("### 보기가전 스톰 V7\n- 다만 견본전자가 더 무겁습니다.", [V7, R10])).toEqual([]);
  });

  it("칭찬을 옮긴 '단점' 줄 다음의 말은 흠이 아니다", () => {
    expect(q("이 값에서는 가성비 끝판왕입니다.", "flaw")).toBeNull();
  });
});

describe("이름을 부르는 여러 꼴", () => {
  const finds = (name: string, text: string) => createMatcher([{ slug: "d", name }]).find(text).map((h) => text.slice(h.start, h.end));

  it("뒤에 이어지는 숫자가 이름인지 값인지 가린다", () => {
    expect(finds("보기가전 V17", "보기가전 V17 : 10만 원대")).toEqual(["보기가전 V17"]);
    expect(finds("보기가전 V17", "보기가전 V175는")).toEqual([]);
  });

  it("'256GB' 는 이름이 아니다", () => {
    expect(finds("견본전자 북 16 라이젠5 16GB 256GB 대학생 노트북", "저장공간이 256GB라 부족합니다")).toEqual([]);
  });

  it("모델 번호 · 가운데 물건 이름 · 브랜드 뒤의 이름만으로도 부른다", () => {
    expect(finds("보기욕실 콤팩트 비데 KD-N330T", "KD-N330T는 건조가 없습니다")).toEqual(["KD-N330T"]);
    expect(finds("보기가전 담은 에어프라이어 3.9L", "보기가전 담은 3.9L는 다이얼식")).toEqual(["보기가전 담은 3.9L"]);
    expect(finds("앤커 네뷸라 견본 3", "네뷸라 견본 3은 밝기가")).toEqual(["네뷸라 견본 3"]);
  });

  it("아주 긴 이름도 금방 읽는다", () => {
    const from = performance.now();
    finds("견본전자 북 16 라이젠5 16GB 256GB AMD 포토샵 대학생 인강용 사무용 업무용 가벼운 고성능 게이밍 영상편집 노트북 추천 정품", "노트북을 고르세요");
    expect(performance.now() - from).toBeLessThan(200);
  });
});

describe("갈래와 AI 이름", () => {
  it("무엇에 대한 말인지", () => {
    expect(topicOf("흡입할 때 소음이 큰 편입니다")).toBe("noise");
    expect(topicOf("무게가 3kg대라 손목이 아픕니다")).toBe("weight");
    expect(topicOf("도크가 커서 자리를 많이 차지합니다")).toBe("size");
    expect(topicOf("앱 한국어가 어색합니다")).toBe("app");
    expect(topicOf("코팅이 벗겨질 수 있습니다")).toBe("durable");
    expect(topicOf("카펫 먼지 흡입은 약합니다")).toBe("perform");
  });

  it("낱말 속에 숨은 글자로 갈래를 잘못 붙이지 않는다", () => {
    const not = (text: string, topic: string) => expect([text, topicOf(text) === topic]).toEqual([text, false]);
    not("일체형은 교체나 벽 공사가 필요해 설치하기 어렵습니다", "body");
    not("필터 교체형 기능이 없는 제품은 효과가 제한적입니다", "body");
    not("기기의 잠재 속도를 충분히 쓰기 어렵습니다", "body");
    not("숫자키가 없는 작은 배열이에요", "body");
    not("잠금화면 광고가 붙습니다", "body");
    not("단단한 콘크리트 벽에서는 작업이 어렵습니다", "body");
    not("닦고 관리하는 데 손이 더 갑니다", "body");
    expect(topicOf("체형에 따라 허리가 불편할 수 있습니다")).toBe("body");
    expect(topicOf("잠자리가 배깁니다")).toBe("body");
  });

  it("같은 이야기는 어느 낱말로 해도 같은 이름을 받는다", () => {
    const id = (text: string) => facetOf(topicOf(text), text);
    expect(["국내 서점 앱 이용이 어렵습니다", "교보문고 앱을 설치할 수 없는 폐쇄형입니다", "안드로이드가 아니라 전자책 앱 설치가 불가합니다"].map(id)).toEqual(["app-store", "app-store", "app-store"]);
    expect(["무게가 1.3킬로그램이라 무겁습니다", "들고 다니기에는 무겁습니다"].map(id)).toEqual(["weight", "weight"]);
    expect(id("상하 각도 조절만 됩니다")).toBe("fit-stand");
  });

  it("넓게 적어 둔 이야기와 견준다", () => {
    expect(facetsIn("밝은 낮에는 흐리고 배터리도 짧습니다")).toEqual(expect.arrayContaining(["perform-bright", "power-life"]));
    expect(facetsIn("그냥 그렇습니다")).toEqual(["etc-?"]);
    const near = (...ids: string[]) => new Set(ids);
    // 갈래를 가르지 못한 흔적은 같은 갈래의 모든 말과 겹칠 수 있다
    expect(touches(near("perform-?"), "줌이 없어 멀리 있는 것은 담기 어렵습니다")).toBe(true);
    expect(touches(near("perform-bright"), "줌이 없어 멀리 있는 것은 담기 어렵습니다")).toBe(false);
    expect(touches(near("perform-bright"), "기능이 단순합니다")).toBe(true);
    expect(touches(near("noise"), "가격이 비쌉니다")).toBe(false);
    // 한 문장에 두 이야기가 있으면 어느 쪽이든
    expect(touches(near("price"), "부피가 크고 가격대가 높습니다")).toBe(true);
    expect(touches(near("size-space"), "부피가 크고 가격대가 높습니다")).toBe(true);
  });

  it("모델 이름이 바뀌어도 어느 AI 인지 안다", () => {
    const of = (model_id: string, name = "", provider = "") => aiOf({ model_id, name, provider });
    expect(of("openai/gpt-6-luna", "GPT-6 Luna")).toBe("chatgpt");
    expect(of("anthropic/claude-haiku-5.5")).toBe("claude");
    expect(of("google/gemini-3.5-flash-lite")).toBe("gemini");
    expect(of("google/ai-overview", "구글 AI 개요", "google")).toBe("google-overview");
    expect(of("naver/ai-briefing", "네이버 AI 브리핑", "naver")).toBe("naver-briefing");
    expect(of("naver/ai-tab", "네이버 AI탭", "naver")).toBe("naver-tab");
    expect(of("x/unknown")).toBeNull();
  });

  it("GenRank.com 이 적어 주는 이름 그대로 — 여섯 곳만 받고, 그만둔 두 곳은 건너뛴다", () => {
    const of = (line: string) => {
      const [model_id = "", name = "", provider = ""] = line.split(" | ");
      return aiOf({ model_id, name, provider });
    };
    expect(
      [
        "anthropic/claude-haiku-5.5 | Claude Haiku 5.5 | Anthropic",
        "google/gemini-3.5-flash-lite | Gemini 3.5 Flash-Lite | Google",
        "openai/gpt-6-luna | GPT-6 Luna | OpenAI",
        "serpapi/google-ai-overview | Google AI Overviews | Google",
        "serpapi/naver-ai-mode | Naver AI Tab | Naver",
        "serpapi/naver-ai-overview | Naver AI Briefing | Naver",
        "serpapi/google-ai-mode | Google AI Mode | Google",
        "serpapi/bing-copilot | Bing Copilot | Microsoft",
      ].map(of),
    ).toEqual(["claude", "gemini", "chatgpt", "google-overview", "naver-tab", "naver-briefing", null, null]);
  });
});
