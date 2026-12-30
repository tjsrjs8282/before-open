import { expect, test } from "@playwright/test";
import { cut, LEAD, live, LONG, on } from "./help";

const saved = (boxes: unknown[]) => JSON.stringify(boxes);

test.beforeEach(async ({ page }) => on(page, "2026-12-24"));

test("뜯은 상자가 저절로 쌓인다", async ({ page }) => {
  await page.goto("/my");
  await expect(page.getByText("아직 뜯은 상자가 없습니다.")).toBeVisible();
  await page.getByRole("link", { name: "상자 보러 가기" }).click();
  await cut(page);
  await page.goto("/my");
  const box = page.getByRole("listitem").filter({ hasText: "견본전자 클린봇 R10 Ultra" });
  await expect(box).toContainText("네이버 AI탭에게 물어봄");
  await expect(box).toContainText("반품은 12월 31일까지, 7일 남음");
  await expect(box).not.toContainText("새로");
  await box.getByRole("button", { name: "견본전자 클린봇 R10 Ultra 치우기" }).click();
  await expect(page.getByText("아직 뜯은 상자가 없습니다.")).toBeVisible();
});

test("뜯은 뒤에 새로 나온 말의 수를 알려 준다", async ({ page }) => {
  await page.addInitScript(
    (value) => localStorage.setItem("before-open:boxes", value),
    saved([
      { slug: LEAD, name: "견본전자 클린봇 R10 Ultra", ai: "chatgpt", day: "2026-12-24", week: "2026-12-13", decided: null },
      { slug: LONG, name: "예시하우스 허리 T80 블랙 에디션 헤드레스트 포함형", ai: null, day: "2026-12-10", week: "2026-12-20", decided: "back" },
    ]),
  );
  await page.goto("/my");
  await expect(page.getByRole("listitem").filter({ hasText: "클린봇" })).toContainText("새로 2장");
  const old = page.getByRole("listitem").filter({ hasText: "허리 T80" });
  await expect(old).toContainText("반품은 12월 17일까지였습니다");
  await expect(old).toContainText("돌려보내기로 함");
  await page.getByRole("link", { name: /클린봇/ }).click();
  await expect(page).toHaveURL(/ai=chatgpt&d=2026-12-24/);
  // 다시 열면 새로 나온 말이 맨 앞에 붙어 있다
  await expect(live(page)).toContainText("새로 나온 말");
  await expect(page.locator("[data-sticker]").filter({ hasText: "새로 나온 말" })).toHaveCount(2);
});

test("남이 고친 저장 칸이어도 멈추지 않는다", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("before-open:boxes", '[{"slug":1},null,{"slug":"x","name":"y","week":"아무 말"}]'));
  await page.goto("/my");
  await expect(page.getByText("아직 뜯은 상자가 없습니다.")).toBeVisible();
});

test("물건 목록 → 물건 → 상자", async ({ page }) => {
  await page.goto("/k");
  await page.getByRole("main").getByRole("link", { name: /사무용 의자/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("사무용 의자");
  await page.getByRole("main").getByRole("link", { name: /허리 T80/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("예시하우스 허리 T80");
});

test("물은 말로 찾아, 물어본 곳에서 온 것을 고르면 그곳이 빼놓은 말부터 붙는다", async ({ page }) => {
  await page.goto("/k/robot-vacuum");
  await page.getByRole("link", { name: "물걸레까지 되는 올인원 로봇청소기 추천해 줘" }).click();
  await expect(page).toHaveURL("/q/home-vacuums-best-robot-vacuum");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("“물걸레까지 되는 올인원 로봇청소기 추천해 줘” 라고 물었다면".replace("” ", "”"));
  await page.getByRole("navigation", { name: "물어본 곳" }).getByRole("link", { name: "Gemini" }).click();
  await expect(page).toHaveURL(/#gemini$/);
  const part = page.locator("#gemini");
  await expect(part).toContainText(/개를 권했습니다/);
  const row = part.getByRole("link", { name: /견본전자 클린봇 R10 Ultra/ });
  await expect(row).toContainText(/빼놓은 말 \d장/);
  await row.click();
  await expect(page).toHaveURL(/ai=gemini$/);
  await expect(live(page)).toContainText("Gemini가 3번 권하면서 안 한 말");
});

test("첫 화면 아래에 세어 보고 안 것과 그 근거가 있다", async ({ page }) => {
  await page.goto("/");
  const found = page.getByRole("region", { name: "답 170개를 세어 보고 안 것" });
  await expect(found).toContainText("2026.12.06부터 2026.12.20까지 AI 6곳");
  await expect(found.getByRole("heading", { level: 3 })).toHaveText([
    "AI가 제품을 권한 답 170개 가운데, 받고 7일 안에 돌려보낼 수 있다고 알려 준 답은 하나도 없었습니다.",
    "같은 AI가 한 주 뒤 같은 제품을 또 권할 때, 28번 가운데 적어도 11번은 지난번에 한 ‘다만’이 사라졌습니다.",
    "AI가 제품을 권한 203번 가운데 적어도 120번은 ‘다만’이 한마디도 없었습니다.",
  ]);
  await expect(found.getByRole("img", { name: /^답 170개를 한 칸씩 늘어놓은 그림/ })).toBeVisible();
  await expect(found.getByRole("listitem")).toHaveText([/권한 답 170$/, /꺼낸 답 8$/, /적은 답 0$/, /7일이라고 적은 답 0$/]);
  await expect(found.getByRole("img", { name: "스티커 열 장 가운데 6장이 빈칸" })).toBeVisible();
  await expect(found).toContainText("열 번에 여섯 번꼴입니다.");
  await found.getByRole("link", { name: "무엇을 어떻게 셌나" }).click();
  await expect(page).toHaveURL("/how");
  await page.goBack();
  // 센 답은 문장까지 다 읽어 볼 수 있다 — 문장마다 원문이 있는 곳으로 간다
  await found.getByRole("link", { name: "그 답 8개 다 읽기" }).click();
  await expect(page).toHaveURL(/\/how#back$/);
  const back = page.locator("#back");
  await back.getByText("반품 이야기를 꺼낸 답 8개").click();
  await expect(back.getByRole("link")).toHaveCount(8);
  await expect(back.getByRole("link").first()).toHaveAttribute("href", /^https:\/\/www\.genrank\.com\/ko-kr\/q\//);
  await page.goBack();
  // 지난주에 한 말이 이번 주에 없던 제품은 그 상자로 이어진다
  await expect(found.getByRole("link", { name: "가나다 뷰 27Q" })).toHaveAttribute("href", /ai=chatgpt$/);
  // 그 말이 정말 없는지 GenRank.com 의 그 질문에서 바로 볼 수 있다
  await expect(found.getByRole("link", { name: "GenRank.com에서 이 질문의 답 보기" })).toHaveAttribute("href", /^https:\/\/www\.genrank\.com\/ko-kr\/q\/[^/]+#model-answers$/);
  await expect(found.getByRole("link", { name: "출처: GenRank.com" })).toHaveAttribute("href", "https://www.genrank.com/ko-kr");
  // 모아서 센 숫자의 출처는 읽은 질문들을 하나씩 이어 둔 곳으로 간다
  await found.getByRole("link", { name: /^읽은 질문 \d+개$/ }).click();
  await expect(page).toHaveURL(/\/how#asked$/);
  const read = page.locator("#asked");
  await expect(read.getByRole("heading", { level: 2 })).toHaveText(/^읽은 질문 \d+개$/);
  await read.locator("summary").first().click();
  await expect(read.getByRole("link", { name: "물걸레까지 되는 올인원 로봇청소기 추천해 줘" })).toHaveAttribute("href", "https://www.genrank.com/ko-kr/q/home-vacuums-best-robot-vacuum#model-answers");
  expect(await read.locator("a").count()).toBe(Number((await read.getByRole("heading", { level: 2 }).textContent())!.match(/\d+/)![0]));
});
