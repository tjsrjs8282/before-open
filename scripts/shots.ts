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
import { GIVE_UP_MS, TROUBLE } from "../lib/trouble.ts";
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
/** 화면이 누를 수 있게 됐나 — 받은 날 단추는 오늘을 안 뒤에야 켜진다 */
const ready = (page: Page) => page.getByRole("button", { name: /^받은 날/, disabled: false }).waitFor();
const blank = async (width: number, height: number, scale: number) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 800, hasTouch: width < 800, locale: "ko-KR", timezoneId: "Asia/Seoul" });
  await page.clock.setFixedTime(new Date(`${today}T10:00:00+09:00`));
  return page;
};
const open = async (width: number, height: number, scale: number, at = "/") => {
  const page = await blank(width, height, scale);
  await page.goto(`${base}${at}`, { waitUntil: "networkidle" });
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
  await ready(page);
  await page.getByRole("button", { name: "상자 뜯기" }).click();
  await page.getByRole("region", { name: "상자 속" }).waitFor();
  // 뚜껑이 젖혀지는 동안 베껴 둔 겉면이 남아 있다
  await page.locator("[data-still]").waitFor({ state: "detached" });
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

const scale = big > 0 ? 3 : 1.5;
const question = async () => save(await open(390, 844, scale, "/q/home-vacuums-best-robot-vacuum"), "6-question");

// 안 될 때 — 하나씩 정말로 일으켜 놓고 찍는다
const goods = async (page: Page) => {
  await ready(page);
  await page.getByRole("button", { name: /품명/ }).click();
};
const slow = async () => {
  const page = await blank(390, 844, scale);
  await page.route("**/data/index.json", () => {}); // 답을 보내지 않는다
  await page.goto(base);
  await page.addStyleTag({ content: "nextjs-portal { display: none }" });
  await goods(page);
  await page.getByText(TROUBLE.slow).waitFor();
  await rest(page);
  await save(page, "7-slow");
};
const none = async () => {
  const page = await open(390, 844, scale);
  await goods(page);
  await page.getByRole("dialog").getByRole("button", { name: "로봇청소기", exact: true }).waitFor();
  await page.getByLabel("이름으로 좁히기").fill("김치냉장고");
  await rest(page);
  await save(page, "8-none");
};
const offline = async () => {
  const page = await open(390, 844, scale);
  await goods(page);
  const list = page.getByRole("dialog");
  await list.getByRole("button", { name: "로봇청소기", exact: true }).click();
  const first = list.getByRole("listitem").getByRole("button").first();
  await first.waitFor();
  await page.context().setOffline(true);
  await first.click();
  await page.getByText(TROUBLE.offlineBox).waitFor();
  await page.waitForTimeout(400);
  await save(page, "9-offline");
};

/** 고른 상자가 끝내 오지 않을 때 — 정말로 스무 초를 기다린다 */
const lost = async () => {
  const page = await open(390, 844, scale);
  await goods(page);
  const list = page.getByRole("dialog");
  await list.getByRole("button", { name: "로봇청소기", exact: true }).click();
  const first = list.getByRole("listitem").getByRole("button").first();
  await first.waitFor();
  await page.route((url) => url.pathname.startsWith("/b/"), () => {}); // 답을 보내지 않는다
  await first.click();
  await page.getByText(TROUBLE.boxFail).waitFor({ timeout: GIVE_UP_MS + 5_000 });
  await rest(page);
  await save(page, "15-lost");
};

/** 붙여 넣은 글에서 아는 제품을 찾지 못했을 때 */
const noProduct = async () => {
  const page = await open(390, 844, scale);
  await page.getByRole("button", { name: "받은 답 넣어 보기" }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("냉장고는 용량이 넉넉한 것으로 고르시고, 설치할 자리를 먼저 재 보세요. 문이 열리는 쪽도 보셔야 합니다.");
  await page.getByText(TROUBLE.noProduct).waitFor();
  await rest(page);
  await save(page, "10-noproduct");
};
/** 받은 답을 넣어 빠진 말을 찾은 것 · 문 앞 사진에 붙인 것 · 답을 세어 보고 안 것 */
const paste = async () => {
  const page = await open(390, 844, scale);
  await page.getByRole("button", { name: "받은 답 넣어 보기" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "받은 답이 없으면 보기 글로" }).click();
  await page.getByRole("dialog").getByRole("heading", { level: 3 }).waitFor();
  await page.waitForTimeout(600);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await save(page, "11-paste");
};
const photo = async () => {
  const page = await open(390, 844, scale);
  await page.getByRole("button", { name: "문 앞 사진에 붙이기" }).click();
  await page.waitForTimeout(1_500);
  await save(page, "12-photo");
};
/** 단추를 누른 채 반쯤 그은 칼 — 센서가 알려 줄 값을 흉내 내어 흘려 보낸다 */
const knife = async () => {
  const page = await open(390, 844, scale);
  await page.getByRole("button", { name: "휴대폰으로 긋기" }).click();
  const thumb = (await page.getByRole("button", { name: "누르고 있으면 칼날이 나오는 단추" }).boundingBox())!;
  await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + thumb.height / 2);
  await page.mouse.down();
  await page.evaluate(async () => {
    const hand = document.querySelector<HTMLElement>("dialog [data-step]")!;
    for (let i = 0; i < 200 && Number(hand.style.getPropertyValue("--cut")) < 0.55; i++) {
      window.dispatchEvent(new DeviceMotionEvent("devicemotion", { acceleration: { x: 3, y: 0, z: 0 }, interval: 16 }));
      await new Promise((done) => setTimeout(done, 16));
    }
  });
  await page.waitForTimeout(300);
  await save(page, "14-knife");
  await page.mouse.up();
};
const found = async () => {
  const page = await open(390, 844, scale);
  await page.locator("#found").evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 30));
  await save(page, "13-found");
};
const foundWide = async () => {
  const page = await open(1440, 900, big > 0 ? 2 : 1);
  await page.locator("#found").evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40));
  await save(page, "wide-found");
};

await Promise.all([phone(), wide(), question(), slow(), none()]);
await Promise.all([offline(), lost(), noProduct(), paste(), photo(), knife(), found(), foundWide()]);
await browser.close();
