import { expect, test } from "@playwright/test";
import { lid, live, on, stickers } from "./help";

test.beforeEach(async ({ page }) => on(page, "2026-12-24"));

test("물어본 AI를 바꾸면 빼놓은 말이 달라진다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /물어본 곳/ }).click();
  const sheet = page.getByRole("dialog", { name: "어느 AI한테 물어봤나요?" });
  await expect(sheet.getByRole("button", { name: /네이버 AI탭/ })).toHaveAttribute("aria-pressed", "true");
  await sheet.getByRole("button", { name: /Gemini/ }).click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/ai=gemini/);
  await expect(live(page)).toContainText("Gemini가 3번 권하면서 안 한 말");
  // Gemini 가 권할 때마다 한 말(도크 높이)과 비슷하게 건드린 말(소모품 · 값 · 관리)은 스티커로 붙지 않는다
  await expect(stickers(page)).toHaveCount(2);
  await page.reload();
  await expect(live(page)).toContainText("Gemini가");
});

test("어디서 물었는지 모르면 모두 붙인다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /물어본 곳/ }).click();
  await page.getByRole("button", { name: /기억나지 않습니다/ }).click();
  await expect(lid(page)).toContainText("모름");
  await expect(live(page)).toContainText("만 한 말");
});

test("받은 날을 바꾸면 마감이 다시 셈해진다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /받은 날/ }).click();
  await page.getByRole("button", { name: /어제/ }).click();
  await expect(lid(page)).toContainText("반품은 12월 30일(수)까지");
  await page.getByRole("button", { name: /받은 날/ }).click();
  await page.getByLabel("다른 날").fill("2026-12-19");
  await expect(lid(page)).toContainText("반품은 12월 28일(월)까지");
});

test("물건을 이름으로 좁혀 고르면 그 상자로 간다. 고른 AI는 따라온다", async ({ page }) => {
  await page.goto("/?ai=claude");
  await page.getByRole("button", { name: /품명/ }).click();
  const sheet = page.getByRole("dialog", { name: "무엇이 왔나요?" });
  await sheet.getByLabel("이름으로 좁히기").fill("스톰v7");
  await sheet.getByRole("button", { name: /보기가전 스톰 V7/ }).click();
  await expect(page).toHaveURL(/%EC%8A%A4%ED%86%B0-v7\?ai=claude/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("보기가전 스톰 V7");
});

test("바깥을 누르거나 Esc 로 닫는다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /물어본 곳/ }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: /물어본 곳/ }).click();
  await page.mouse.click(195, 30);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
