// 문 앞 사진에 붙이기 — 사진을 고르고, 붙이고, 저장한 파일까지 열어 본다.

import { readFile } from "node:fs/promises";
import { type CDPSession, expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { TROUBLE } from "../lib/trouble";
import { on } from "./help";

const room = (page: Page) => page.getByRole("dialog", { name: "문 앞 사진에 붙이기" });
const stage = (page: Page) => room(page).getByRole("group");
const openRoom = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "문 앞 사진에 붙이기" }).click();
  await expect(room(page)).toBeVisible();
  await expect(room(page).getByRole("status")).toContainText("사진은 이 기기에서만 다룹니다.");
};
const save = async (page: Page) => {
  const [file] = await Promise.all([page.waitForEvent("download"), room(page).getByRole("button", { name: "저장" }).click()]);
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) };
};
/** 첫 스티커의 노란 종이가 화면에서 차지하는 몫 */
const yellow = (page: Page) =>
  room(page)
    .locator("canvas")
    .evaluate((el: HTMLCanvasElement) => {
      const { data } = el.getContext("2d")!.getImageData(0, 0, el.width, el.height);
      let n = 0;
      let [sx, sy] = [0, 0];
      for (let i = 0; i < data.length; i += 4) {
        const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
        if (r > 190 && g > 145 && b < 80 && r - g < 75) {
          n++;
          sx += (i / 4) % el.width;
          sy += Math.floor(i / 4 / el.width);
        }
      }
      return { share: n / (data.length / 4), x: sx / n / el.width, y: sy / n / el.width };
    });

test.beforeEach(async ({ page }) => on(page, "2026-12-24"));

test("문 앞 그림에 첫 스티커 두 장과 반품 날짜가 붙어 있고, 떼면 그림에서도 사라진다", async ({ page }) => {
  await openRoom(page);
  await expect(stage(page)).toHaveAccessibleName(/^문 앞에 놓인 상자 그림에 스티커 3장\./);
  await expect.poll(async () => (await yellow(page)).share).toBeGreaterThan(0.04);
  await room(page).getByRole("button", { name: /^청소 · 관리,/ }).click();
  await expect(stage(page)).toHaveAccessibleName(/스티커 2장\./);
  await expect.poll(async () => (await yellow(page)).share).toBeLessThan(0.02);
});

test("고른 사진에 붙여 저장하면, 찍은 곳 같은 정보는 따라가지 않는다", async ({ page }) => {
  // 옆으로 누운 채 찍은 곳이 적힌 사진 — 휴대폰이 찍은 것과 같은 꼴
  const shot = await sharp({ create: { width: 800, height: 600, channels: 3, background: "#8d8f92" } })
    .withMetadata({ orientation: 6, exif: { IFD0: { Make: "BEFORE-OPEN-TEST" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "37/1 33/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "126/1 58/1 0/1" } } })
    .jpeg()
    .toBuffer();
  expect(shot.includes("BEFORE-OPEN-TEST")).toBe(true);
  expect((await sharp(shot).metadata()).orientation).toBe(6);

  await openRoom(page);
  await room(page).locator('input[type="file"]').setInputFiles({ name: "문 앞.jpg", mimeType: "image/jpeg", buffer: shot });
  await expect(stage(page)).toHaveAccessibleName(/^고른 사진에 스티커 3장\./);
  await expect(room(page)).toContainText("송장의 주소와 전화번호는 스티커로 가리세요.");
  await expect.poll(async () => (await yellow(page)).share).toBeGreaterThan(0.04);

  const { name, bytes } = await save(page);
  expect(name).toBe("견본전자 클린봇 R10 Ultra 뜯기 전에.jpg");
  const saved = await sharp(bytes).metadata();
  expect(saved.format).toBe("jpeg");
  // 바로 세운 크기에 꼬리표 한 줄
  expect([saved.width, saved.height]).toEqual([600, 845]);
  expect(saved.exif).toBeUndefined();
  expect(bytes.includes("BEFORE-OPEN-TEST")).toBe(false);
  expect(bytes.includes("Exif")).toBe(false);
  await expect(room(page).getByRole("status")).toHaveText("사진을 저장했습니다.");
});

test("끌어서 옮기고, 빈 데를 눌러 보내고, 키보드로도 옮긴다", async ({ page }) => {
  await openRoom(page);
  await expect.poll(async () => (await yellow(page)).share).toBeGreaterThan(0.04);
  const first = await yellow(page);
  const box = (await stage(page).boundingBox())!;
  const at = (x: number, y: number) => [box.x + x * box.width, box.y + y * box.width] as const;
  await page.mouse.move(...at(0.42, 0.55));
  await page.mouse.down();
  await page.mouse.move(...at(0.62, 0.35), { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await yellow(page)).x - first.x).toBeGreaterThan(0.12);
  const moved = await yellow(page);
  expect(first.y - moved.y).toBeGreaterThan(0.12);

  await page.mouse.click(...at(0.3, 0.2));
  await expect.poll(async () => moved.x - (await yellow(page)).x).toBeGreaterThan(0.15);

  const tapped = await yellow(page);
  await stage(page).focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await yellow(page)).x - tapped.x).toBeGreaterThan(0.08);
  const before = await yellow(page);
  for (let i = 0; i < 4; i++) await page.keyboard.press("+");
  await expect.poll(async () => (await yellow(page)).share / before.share).toBeGreaterThan(1.25);
});

test("두 손가락을 벌리면 커진다", async ({ page, context }) => {
  await openRoom(page);
  await expect.poll(async () => (await yellow(page)).share).toBeGreaterThan(0.04);
  const before = await yellow(page);
  const box = (await stage(page).boundingBox())!;
  const cdp: CDPSession = await context.newCDPSession(page);
  const two = (gap: number) => [-1, 1].map((side, id) => ({ id, x: box.x + 0.42 * box.width + side * gap, y: box.y + 0.55 * box.width }));
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: two(20) });
  for (let gap = 22; gap <= 34; gap += 2) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: two(gap) });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(async () => (await yellow(page)).share / before.share).toBeGreaterThan(1.8);
});

test("사진이 아닌 것을 고르면 말하고, 붙어 있던 것은 그대로다", async ({ page }) => {
  await openRoom(page);
  await room(page).locator('input[type="file"]').setInputFiles({ name: "글.jpg", mimeType: "image/jpeg", buffer: Buffer.from("사진이 아닙니다") });
  await expect(room(page).getByRole("status")).toHaveText(TROUBLE.badPhoto);
  await expect(stage(page)).toHaveAccessibleName(/^문 앞에 놓인 상자 그림에 스티커 3장\./);
});

test("Esc 와 닫기로 닫히고, 누르던 단추로 돌아온다", async ({ page }) => {
  await openRoom(page);
  await page.keyboard.press("Escape");
  await expect(room(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "문 앞 사진에 붙이기" })).toBeFocused();
  await page.getByRole("button", { name: "문 앞 사진에 붙이기" }).click();
  await room(page).getByRole("button", { name: "닫기" }).click();
  await expect(room(page)).toHaveCount(0);
});
