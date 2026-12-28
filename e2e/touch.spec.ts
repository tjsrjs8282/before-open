// 손가락과 눈 — 누르는 것이 너무 작지 않은지, 글자가 바탕에 묻히지 않는지 휴대폰 크기에서 잰다.

import { expect, type Page, test } from "@playwright/test";
import { at, cut, LEAD, LONG, on, ready, settle } from "./help";
import { LIMITS, measure } from "./measure";

const LIST = "/q/home-vacuums-best-robot-vacuum";
const back = async (page: Page) => {
  await cut(page);
  await page.getByRole("button", { name: "돌려보내기" }).click();
};
const pick = async (page: Page) => {
  await page.getByRole("button", { name: /품명/ }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: /견본전자 클린봇/ })).toBeVisible();
};
/** 받은 답을 넣어 결과까지 나온 창 */
const paste = async (page: Page) => {
  await page.getByRole("button", { name: "받은 답 넣어 보기" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "받은 답이 없으면 보기 글로" }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: /빠진 말 6장/ })).toBeVisible();
};
const photo = async (page: Page) => {
  await page.getByRole("button", { name: "문 앞 사진에 붙이기" }).click();
  await expect(page.getByRole("dialog").getByRole("status")).toContainText("사진은 이 기기에서만 다룹니다.");
};
const knife = async (page: Page) => {
  await ready(page);
  await page.getByRole("button", { name: "휴대폰으로 긋기" }).click();
  await expect(page.getByRole("dialog", { name: "휴대폰이 칼입니다" })).toBeVisible();
};
/** 새로 붙은 말이 있는 상자와, 이름이 길고 날짜가 지난 상자 */
const boxes = async (page: Page) => {
  await page.evaluate(
    (value) => localStorage.setItem("before-open:boxes", value),
    JSON.stringify([
      { slug: LEAD, name: "견본전자 클린봇 R10 Ultra", ai: "chatgpt", day: "2026-12-24", week: "2026-12-13", decided: null },
      { slug: LONG, name: "예시하우스 허리 T80 블랙 에디션 헤드레스트 포함형", ai: null, day: "2026-12-10", week: "2026-12-20", decided: "back" },
    ]),
  );
  await page.reload();
  await expect(page.getByRole("listitem").filter({ hasText: "클린봇" })).toContainText("새로 2장");
};
const SCREENS: [string, string, ((page: Page) => Promise<void>)?][] = [
  ["첫 화면", "/"],
  ["받은 답", "/", paste],
  ["문 앞 사진에 붙이기", "/", photo],
  ["휴대폰으로 긋기", "/", knife],
  ["긴 이름", at(LONG)],
  ["상자 속", at(LEAD), back],
  ["물건 고르기", "/", pick],
  ["물건 목록", "/k"],
  ["물건", "/k/robot-vacuum"],
  ["질문", LIST],
  ["내 상자", "/my", boxes],
  ["센 방법", "/how", async (page) => {
    for (const box of await page.locator("main summary").all()) await box.click();
  }],
];

for (const width of [320, 390]) {
  for (const [name, path, step] of SCREENS) {
    test(`${name} ${width}: 누르는 것과 글자`, async ({ page }) => {
      await on(page, "2026-12-24");
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      await step?.(page);
      await settle(page);
      const { small, faint, tiny, over } = await page.evaluate(measure, LIMITS);
      expect(small, "작아서 누르기 어려운 것").toEqual([]);
      expect(faint, "바탕에 묻히는 글자").toEqual([]);
      expect(tiny, "너무 작은 글자").toEqual([]);
      expect(over, "옆으로 넘친 길이").toBeLessThanOrEqual(0);
    });
  }
}
