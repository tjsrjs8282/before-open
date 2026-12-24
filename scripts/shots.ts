// 화면 그림을 찍는다. 앱을 먼저 띄워 두고(npm run dev, 또는 npm run build 뒤 npm start) 부른다.
//   npm run shots                     docs/screens 에 README 그림
//   npm run shots -- --big <폴더>     글에 붙일 큰 그림(가로 1170)
// 오늘은 가장 새로 잰 주의 나흘 뒤로 못 박는다 — 언제 찍어도 같은 날짜가 나온다.

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";
import { addDays } from "../lib/dates.ts";
import { store } from "../lib/store.ts";
import { ROOT } from "./glyphs.ts";

const big = process.argv.indexOf("--big");
const out = path.resolve(big > 0 ? (process.argv[big + 1] ?? "") : path.join(ROOT, "docs/screens"));
const base = process.env.BASE ?? "http://localhost:3060";
const week = store().facts.weeks[0];
if (!week) throw new Error("자료가 없습니다. npm run data 나 npm run sample 을 먼저 돌려 주세요.");
const today = addDays(week, 4);

const browser = await chromium.launch(process.env.CI ? {} : { channel: "chrome" });
await mkdir(out, { recursive: true });

const save = async (page: Page, name: string) => {
  const file = path.join(out, `${name}.jpg`);
  const { size } = await sharp(await page.screenshot())
    .jpeg({ quality: big > 0 ? 92 : 74, mozjpeg: true })
    .toFile(file);
  console.log(`${path.relative(ROOT, file)}  ${Math.round(size / 1024)}KB`);
};
const rest = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
  });
const open = async (width: number, height: number, scale: number) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 800, hasTouch: width < 800, locale: "ko-KR", timezoneId: "Asia/Seoul" });
  await page.clock.setFixedTime(new Date(`${today}T10:00:00+09:00`));
  await page.goto(base, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "nextjs-portal { display: none }" });
  // 모서리가 한 번 들썩이고 가라앉을 때까지
  await page.waitForTimeout(2_500);
  await rest(page);
  return page;
};

const phone = async () => {
  const page = await open(390, 844, big > 0 ? 3 : 1.5);
  await save(page, "1-outside");

  // 모서리를 잡고 반쯤 뗀 채
  const sticker = (await page.locator('[data-live="true"]').first().boundingBox())!;
  const at = (x: number, y: number) => [sticker.x + sticker.width * x, sticker.y + sticker.height * y] as const;
  await page.mouse.move(...at(0.96, 0.94));
  await page.mouse.down();
  for (let i = 1; i <= 16; i++) await page.mouse.move(...at(0.96 - (0.78 * i) / 16, 0.94 - (0.62 * i) / 16));
  await page.waitForTimeout(400);
  await save(page, "2-peel");
  await page.mouse.up();

  await page.goto(base, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "nextjs-portal { display: none }" });
  await page.getByRole("button", { name: "상자 뜯기" }).click();
  await page.getByRole("region", { name: "상자 속" }).waitFor();
  // 뚜껑이 젖혀지는 동안 베껴 둔 겉면이 남아 있다
  await page.locator("body > div[inert]").waitFor({ state: "detached" });
  await rest(page);
  await save(page, "3-open");

  await page.getByRole("heading", { name: "돌려보낼 수 있는 마지막 날" }).evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 76));
  await save(page, "4-due");

  await page.getByRole("button", { name: "돌려보내기" }).click();
  await page.getByRole("heading", { name: "어떻게 할까요?" }).evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 76));
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await save(page, "5-back");
};
const wide = async () => save(await open(1440, 900, big > 0 ? 2 : 1), "wide");

await Promise.all([phone(), wide()]);
await browser.close();
