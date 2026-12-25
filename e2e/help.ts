import { expect, type Page } from "@playwright/test";

export const LEAD = "sample-견본전자-클린봇-r10-ultra";
export const LONG = "sample-예시하우스-허리-t80-블랙-에디션-헤드레스트-포함형";
export const at = (slug: string, search = "") => `/b/${encodeURIComponent(slug)}${search}`;

/** 날짜로 셈하는 화면이라 오늘을 못 박는다 — 견본의 가장 새 주는 2026-12-20 이다 */
export const on = (page: Page, day: string) => page.clock.setFixedTime(new Date(`${day}T10:00:00+09:00`));

export const lid = (page: Page) => page.getByRole("region", { name: "상자 겉면" });
export const inside = (page: Page) => page.getByRole("region", { name: "상자 속" });
export const stickers = (page: Page) => page.locator("[data-sticker]");
export const live = (page: Page) => page.locator('[data-sticker][data-live="true"]').first();

/** 화면이 누를 수 있게 될 때까지 — 받은 날 단추는 오늘을 안 뒤에야 켜진다. 바쁜 컴퓨터에서는 그 전에 키가 먼저 눌린다 */
export const ready = (page: Page) => page.getByRole("button", { name: /^받은 날/, disabled: false }).waitFor();

export const cut = async (page: Page) => {
  await page.getByRole("button", { name: "상자 뜯기" }).click();
  await expect(inside(page)).toBeVisible();
  // 뚜껑이 젖혀지는 동안 베껴 둔 겉면이 남아 있다
  await expect(page.locator("[data-still]")).toHaveCount(0);
};

/** 스티커가 다 내려앉을 때까지 — 움직이는 동안 잰 자리는 틀린다 */
export const settle = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
  });
