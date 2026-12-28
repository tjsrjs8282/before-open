// 휴대폰을 칼로 — 흰 단추를 누른 채 그으면 뜯긴다. 움직임은 센서가 알려 주는 값을 흉내 내어 흘려 보낸다.

import { expect, type Page, test } from "@playwright/test";
import { at, inside, LEAD, lid, on, ready } from "./help";

test.beforeEach(async ({ page }) => {
  await on(page, "2026-12-24");
});

/** answer 는 움직임을 읽어도 되는지 물었을 때의 답이다. 시험 브라우저마다 달라서 여기에서 정한다 */
const enter = async (page: Page, answer: "granted" | "denied" = "granted") => {
  await page.addInitScript((answer) => {
    (DeviceMotionEvent as unknown as { requestPermission: () => Promise<string> }).requestPermission = async () => answer;
  }, answer);
  await page.goto(at(LEAD));
  await ready(page);
  await page.getByRole("button", { name: "휴대폰으로 긋기" }).click();
  await expect(page.getByRole("dialog", { name: "휴대폰이 칼입니다" })).toBeVisible();
};
const press = async (page: Page) => {
  const box = (await page.getByRole("button", { name: "누르고 있으면 칼날이 나오는 단추" }).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
};
/** meters 만큼 seconds 동안 긋는 가속도 */
const sweep = (page: Page, meters: number, seconds: number) =>
  page.evaluate(
    async ([meters, seconds]) => {
      const n = Math.round(seconds! * 60);
      for (let i = 1; i <= n; i++) {
        const u = i / n;
        const x = (meters! * (60 * u - 180 * u ** 2 + 120 * u ** 3)) / seconds! ** 2;
        window.dispatchEvent(new DeviceMotionEvent("devicemotion", { acceleration: { x, y: 0, z: 0 }, interval: 16 }));
        await new Promise((done) => setTimeout(done, 16));
      }
    },
    [meters, seconds],
  );
const said = (page: Page) => page.getByRole("dialog").getByRole("status");
const cutSoFar = (page: Page) => page.locator("dialog [data-step]").evaluate((el) => Number(getComputedStyle(el).getPropertyValue("--cut")));

test("흰 단추를 누른 채 그으면 상자가 뜯긴다", async ({ page }) => {
  await enter(page);
  await expect(said(page)).toContainText("누르고 있으면 칼날이 나옵니다");
  await press(page);
  await expect(said(page)).toHaveText("그대로 테이프를 따라 그으세요.");
  await sweep(page, 0.3, 0.6);
  await expect(inside(page)).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.mouse.up();
});

test("누르지 않고 움직인 것은 셈하지 않는다", async ({ page }) => {
  await enter(page);
  await sweep(page, 0.4, 0.5);
  expect(await cutSoFar(page)).toBe(0);
  await expect(lid(page)).toBeAttached();
  await expect(inside(page)).toBeHidden();
});

test("덜 그으면 그만큼만 갈리고, 이어서 그으면 마저 뜯긴다", async ({ page }) => {
  await enter(page);
  await press(page);
  await sweep(page, 0.06, 0.35);
  await page.mouse.up();
  await expect(said(page)).toContainText("아직 덜 뜯겼습니다");
  const some = await cutSoFar(page);
  expect(some).toBeGreaterThan(0.1);
  expect(some).toBeLessThan(1);
  await press(page);
  await sweep(page, 0.2, 0.5);
  await expect(inside(page)).toBeVisible();
  await page.mouse.up();
});

test("누르는 동안 말이 바뀌어도 단추는 그 자리에 있다", async ({ page }) => {
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 640 });
    await enter(page);
    const slot = page.getByRole("button", { name: "누르고 있으면 칼날이 나오는 단추" }).locator("..");
    const before = (await slot.boundingBox())!;
    await press(page);
    await expect(said(page)).toHaveText("그대로 테이프를 따라 그으세요.");
    expect((await slot.boundingBox())!, `${width}`).toEqual(before);
    await page.mouse.up();
  }
});

for (const [width, height] of [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [740, 360],
  [820, 1180],
] as const) {
  test(`${width}×${height} 칼 화면이 밀지 않고 다 들어온다`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await enter(page);
    const cut = await page.getByRole("dialog").evaluate((el) =>
      [...el.querySelectorAll("h2, p, button")].filter((x) => x.closest("[hidden]") === null && getComputedStyle(x).visibility !== "hidden" && x.getBoundingClientRect().width > 0).flatMap((x) => {
        const r = x.getBoundingClientRect();
        return r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 ? [`${x.tagName} ${x.textContent?.slice(0, 20)} ${Math.round(r.bottom)}`] : [];
      }),
    );
    expect(cut).toEqual([]);
  });
}

test("움직임을 알려 주지 않는 기기에서는 까닭을 말하고, 긋지 않고 뜯는다", async ({ page }) => {
  await enter(page);
  await press(page);
  await expect(said(page)).toContainText("움직인 것을 알려 주지 않아 그을 수 없습니다");
  await page.mouse.up();
  await expect(said(page)).toContainText("움직인 것을 알려 주지 않아 그을 수 없습니다");
  await page.getByRole("button", { name: "긋지 않고 뜯기" }).click();
  await expect(inside(page)).toBeVisible();
});

test("움직임 읽기를 막으면 그렇다고 말한다", async ({ page }) => {
  await enter(page, "denied");
  await expect(said(page)).toContainText("움직임을 읽지 못하게 되어 있어");
  // 눌러 보아도 까닭이 그대로 남아 있다
  await press(page);
  await expect(page.locator("dialog [data-out]")).toBeAttached();
  await expect(said(page)).toContainText("움직임을 읽지 못하게 되어 있어");
  await page.mouse.up();
  await page.getByRole("button", { name: "닫기" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(lid(page)).toBeVisible();
});

test("키보드로는 누르는 것만으로 뜯는다", async ({ page }) => {
  await enter(page);
  await page.getByRole("button", { name: "누르고 있으면 칼날이 나오는 단추" }).focus();
  await page.keyboard.press("Enter");
  await expect(inside(page)).toBeVisible();
});
