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
  await expect(box).toContainText("12월 31일(목)까지 반품할 수 있습니다");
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
  await expect(old).toContainText("12월 17일(목)에 반품 날짜가 지났습니다");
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

test("새로 잰 답을 못 가져왔으면 그렇다고 적는다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("새로 잰 답을 아직 가져오지 못했습니다.")).toHaveCount(0);
  await on(page, "2027-01-05");
  await page.goto("/");
  await expect(page.getByText("새로 잰 답을 아직 가져오지 못했습니다. 12월 20일에 잰 답까지만 붙어 있습니다.")).toBeVisible();
});

test("물건 목록 → 물건 → 상자", async ({ page }) => {
  await page.goto("/k");
  await page.getByRole("main").getByRole("link", { name: /사무용 의자/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("사무용 의자");
  await page.getByRole("main").getByRole("link", { name: /허리 T80/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("예시하우스 허리 T80");
});

test("첫 화면 아래에 세어 보고 안 것과 그 근거가 있다", async ({ page }) => {
  await page.goto("/");
  const found = page.getByRole("region", { name: /AI가 제품을 권한 203번 가운데 적어도 120번은 ‘다만’이 한마디도 없었습니다/ });
  await expect(found.getByRole("img", { name: "스티커 열 장 가운데 6장이 빈칸" })).toBeVisible();
  await expect(found).toContainText("열 번에 여섯 번꼴입니다. 2026.12.06부터 2026.12.20까지 잰 AI 6곳의 답 170개에서 셌습니다.");
  await expect(found.getByRole("link", { name: "출처: GenRank.com" })).toHaveAttribute("href", "https://www.genrank.com");
  await found.getByRole("link", { name: "무엇을 어떻게 셌나" }).click();
  await expect(page).toHaveURL("/how");
});

test("없는 주소는 목록으로 이어 준다", async ({ page }) => {
  const res = await page.goto("/b/no-such-box");
  expect(res!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("주소가 잘못 적힌 상자입니다");
  await page.getByRole("link", { name: "물건 목록에서 찾기" }).click();
  await expect(page).toHaveURL("/k");
});
