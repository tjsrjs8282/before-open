// 휴대폰에서 어떤지 재서 docs/phone.md 에 적는다. 짐작이 아니라 운영 빌드를 띄워 놓고 잰 값이다.
//   npm run build && npx next start -p 3062      다른 창에서
//   BASE=http://localhost:3062 npm run phone

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { type Browser, chromium, type Page } from "@playwright/test";
import { LIMITS, measure } from "../e2e/measure.ts";
import { addDays, type Day, dotted } from "../lib/dates.ts";
import { store } from "../lib/store.ts";
import { ROOT } from "./glyphs.ts";

const base = process.env.BASE ?? "http://localhost:3060";
const { facts } = store();
const week = facts.weeks[0];
if (!week || facts.sample) throw new Error("진짜 자료로 띄운 뒤에 불러 주세요.");
const today = addDays(week, 1);
/** 글머리에 적는 날은 정말로 잰 날이다. 화면 속 오늘은 위의 today 로 못 박는다 */
const measured = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10) as Day;

const SIZES: [number, number, string][] = [
  [320, 568, "가장 작은 폰"],
  [360, 640, "주소창이 보이는 작은 폰"],
  [360, 740, "작은 폰"],
  [375, 667, "단추 있는 아이폰"],
  [390, 844, "보통 폰"],
  [430, 932, "큰 폰"],
  [768, 1024, "펼친 폴드, 태블릿"],
  [820, 1180, "큰 태블릿"],
];
const saved = [
  { slug: facts.lead!.slug, name: "첫 화면의 제품", ai: facts.lead!.ai, day: today, week, decided: null },
  { slug: "지난-상자", name: "이름이 아주 길어서 두 줄로 넘어가는 제품 이름 2026년형 블랙 에디션", ai: null, day: addDays(today, -20), week, decided: "back" },
];
const press = (name: string | RegExp) => async (page: Page) => {
  await page.getByRole("button", { name }).first().click();
  await page.locator("dialog[open]").waitFor();
  await page.waitForTimeout(900);
};
const SCREENS: [string, string, ((page: Page) => Promise<void>)?][] = [
  ["첫 화면", "/"],
  ["상자 속", "/#in"],
  ["물건 고르기", "/", press(/^품명/)],
  ["받은 답 넣어 보기", "/", async (page) => {
    await press("받은 답 넣어 보기")(page);
    await page.getByRole("dialog").getByRole("button", { name: "받은 답이 없으면 보기 글로" }).click();
    await page.waitForTimeout(900);
  }],
  ["문 앞 사진에 붙이기", "/", press("문 앞 사진에 붙이기")],
  ["휴대폰으로 긋기", "/", press("휴대폰으로 긋기")],
  ["물건 목록", "/k"],
  ["물건 하나", "/k/robot-vacuum"],
  ["물은 말로 찾기", "/q/home-vacuums-best-robot-vacuum"],
  ["내 상자", "/my"],
  ["무엇을 어떻게 셌나", "/how", async (page) => {
    for (const box of await page.locator("main summary").all()) await box.click();
  }],
];

const open = async (browser: Browser, width: number, height: number, at: string) => {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "ko-KR", timezoneId: "Asia/Seoul" });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(`${today}T10:00:00+09:00`));
  await page.addInitScript((value) => localStorage.setItem("before-open:boxes", value), at === "/my" ? JSON.stringify(saved) : "[]");
  await page.goto(`${base}${at}`, { waitUntil: "load" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
  });
  return page;
};
const inOrder = async <T, R>(list: readonly T[], lanes: number, run: (item: T) => Promise<R>): Promise<R[]> => {
  const out: R[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: lanes }, async () => {
    while (next < list.length) {
      const at = next++;
      out[at] = await run(list[at]!);
    }
  }));
  return out;
};

const browser = await chromium.launch(process.env.CI ? {} : { channel: "chrome" });

// 1. 첫 화면에 송장 · 스티커 · 칼이 다 들어오나
const first = await inOrder(SIZES, 4, async ([width, height, name]) => {
  const page = await open(browser, width, height, "/");
  const bottoms = await page.evaluate(() => {
    const bottom = (at: string) => Math.round(document.querySelector(at)?.getBoundingClientRect().bottom ?? Infinity);
    return { bill: Math.round(document.querySelector('button[aria-haspopup="dialog"]')!.parentElement!.parentElement!.getBoundingClientRect().bottom), sticker: bottom("[data-sticker]"), knife: bottom("[data-tape]") };
  });
  await page.context().close();
  return { name, width, height, ...bottoms };
});

// 2. 보통 폰의 첫 화면과 칼 화면에서 무엇이 어디에 있나
const PLACES: Record<"home" | "knife", [string, string][]> = {
  home: [
    ["이름과 메뉴", "[data-lid] > header"],
    ["무엇을 하는 곳인지 두 줄", "h1"],
    ["송장: 품명, 물어본 곳, 받은 날, 반품 마감", "[data-lid] > :nth-child(3)"],
    ["첫 스티커: 그 AI가 안 한 말과 GenRank.com 링크", "[data-sticker]"],
    ["받은 답 넣어 보기 · 문 앞 사진에 붙이기", "[data-lid] > :nth-child(5)"],
    ["다음에 새 말이 붙는 날", 'a[href$="#fresh"]'],
    ["테이프: 밀어서 뜯는 칼, 휴대폰으로 긋기", "[data-tape]"],
  ],
  knife: [
    ["비치는 상자와 테이프, 칼날", "dialog [data-step] > div:first-child"],
    ["그은 만큼 짙어지는 ‘드르륵’", "dialog [data-step] > div:last-child > p"],
    ["엄지로 누르고 있는 단추", 'dialog button[aria-label^="누르고"]'],
    ["하는 법", "dialog div:has(> h2)"],
    ["닫기 · 긋지 않고 뜯기", "dialog [data-step] > div:last-child > div:last-child"],
  ],
};
const where = async (page: Page, list: [string, string][]) =>
  page.evaluate((list) => list.map(([name, at]) => {
    const r = document.querySelector(at)?.getBoundingClientRect();
    if (!r) throw new Error(`${name} 자리를 찾지 못했습니다: ${at}`);
    return { name, top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width) };
  }), list);
const usual = await open(browser, 390, 844, "/");
const home = await where(usual, PLACES.home);
await press("휴대폰으로 긋기")(usual);
const knife = await where(usual, PLACES.knife);
await usual.context().close();
const placed = (rows: typeof home) => rows.map((r) => `| ${r.name} | ${r.top} ~ ${r.bottom} | ${r.width} |`).join("\n");

// 3. 화면마다 가장 작은 것
const jobs = SCREENS.flatMap((screen) => [320, 360, 390, 430, 768].map((width) => ({ screen, width })));
const each = await inOrder(jobs, 4, async ({ screen: [name, at, step], width }) => {
  const page = await open(browser, width, 844, at);
  await step?.(page);
  const got = await page.evaluate(measure, LIMITS);
  await page.context().close();
  return { name, width, ...got };
});

// 4. 느린 휴대폰 — 중급기를 흉내 내 CPU 를 네 배 느리게, 망은 느린 4G 로. 다른 것과 겹치지 않게 따로 잰다
const speed = async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "ko-KR" });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  let bytes = 0;
  cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
  await page.addInitScript(() => {
    const got = { lcp: 0, cls: 0 };
    Object.assign(window, { got });
    new PerformanceObserver((list) => list.getEntries().forEach((e) => (got.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => list.getEntries().forEach((e) => (got.cls += (e as unknown as { value: number }).value))).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForTimeout(1_500);
  const { lcp, cls } = await page.evaluate(() => (window as unknown as { got: { lcp: number; cls: number } }).got);
  const kb = Math.round(bytes / 1024);
  // 스티커를 끌어 떼는 동안 그림 사이의 틈
  const sticker = (await page.locator('[data-live="true"]').first().boundingBox())!;
  await page.evaluate(() => {
    const gaps: number[] = [];
    Object.assign(window, { gaps });
    let before = performance.now();
    const tick = (now: number) => {
      gaps.push(now - before);
      before = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const at = (x: number, y: number) => [sticker.x + sticker.width * x, sticker.y + sticker.height * y] as const;
  await page.mouse.move(...at(0.96, 0.94));
  await page.mouse.down();
  for (let i = 1; i <= 60; i++) {
    await page.mouse.move(...at(0.96 - (0.7 * i) / 60, 0.94 - (0.6 * i) / 60));
    await page.waitForTimeout(8);
  }
  const gaps = (await page.evaluate(() => (window as unknown as { gaps: number[] }).gaps)).slice(2).sort((a, b) => a - b);
  await page.mouse.up();
  await context.close();
  return { lcp, cls, kb, frame: gaps[Math.floor(gaps.length * 0.95)]! };
};
const runs = [await speed(), await speed(), await speed()];
await browser.close();
const middle = (pick: (r: (typeof runs)[number]) => number) => runs.map(pick).sort((a, b) => a - b)[1]!;

const worst = SCREENS.map(([name]) => {
  const mine = each.filter((x) => x.name === name);
  const low = (pick: (x: (typeof mine)[number]) => number) => Math.min(...mine.map(pick));
  return { name, tap: low((x) => x.tap), text: low((x) => x.text), ratio: low((x) => x.ratio), big: low((x) => x.big), over: Math.max(...mine.map((x) => x.over)), wrong: mine.flatMap((x) => [...x.small, ...x.faint, ...x.tiny].map((w) => `${x.width} ${w}`)) };
});
for (const w of worst) if (w.wrong.length > 0) console.log(w.name, w.wrong);

const md = `# 휴대폰에서 잰 값

${dotted(measured)}에 운영 빌드를 띄워 놓고 크롬의 휴대폰 화면으로 잰 값입니다. 도구는 [\`scripts/phone.ts\`](../scripts/phone.ts)이고 \`npm run phone\` 으로 다시 잽니다. 실제 기기의 발열이나 손맛은 이것으로 알 수 없습니다.

## 첫 화면에 다 들어오나

송장(무엇이 왔고 언제까지 반품하나), 첫 스티커, 상자를 뜯는 칼의 아랫변이 화면 위에서 몇 px 인지입니다. 화면 높이보다 작으면 밀지 않고 보입니다.

| 화면 | 크기 | 송장 | 스티커 | 칼 | |
|---|---|---|---|---|---|
${first.map((f) => `| ${f.name} | ${f.width}×${f.height} | ${f.bill} | ${f.sticker} | ${f.knife} | ${f.knife <= f.height ? "다 보임" : f.sticker <= f.height ? "칼은 조금 밀어야 보임" : "스티커까지 밀어야 보임"} |`).join("\n")}

## 무엇이 어디에 있나

390×844에서 위에서부터 몇 px에 놓이고 폭이 얼마인지입니다. 여백은 좌우 16입니다.

| 첫 화면 | 위 ~ 아래 | 폭 |
|---|---|---|
${placed(home)}

| 휴대폰으로 긋는 화면 | 위 ~ 아래 | 폭 |
|---|---|---|
${placed(knife)}

화면 크기가 달라지면 이렇게 바뀝니다. 규칙은 [\`parcel.module.css\`](../components/parcel.module.css)와 [\`phoneknife.module.css\`](../components/phoneknife.module.css)에 있습니다.

| 화면 | 바뀌는 것 |
|---|---|
| 폭 350까지 | 테이프의 칼과 글자, 바코드가 작아지고 출처 줄이 12에서 11.5가 됩니다 |
| 폭 599까지, 높이 760까지 | 송장의 줄과 여백을 줄이고 스티커를 화면 높이의 33%로 낮춥니다. 칼이 첫 화면에 남습니다 |
| 높이 830부터 | 다음에 새 말이 붙는 날이 첫 화면에 나옵니다 |
| 폭 600부터 1179까지 | 읽을 것을 가운데 540에 모으고, 첫 두 줄을 21에서 27로 키웁니다 |
| 폭 1180부터 | 두 칸이 됩니다. 송장은 왼쪽에 남고, 스티커는 겹치지 않게 오른쪽에 흩어 붙습니다 |
| 칼 화면, 높이 660까지 | 비치는 상자를 낮추고 글자를 16에서 15로 줄여 하는 법까지 다 들어옵니다 |
| 칼 화면, 높이 540까지(눕힌 폰) | 단추는 왼쪽, 하는 법은 오른쪽에 둡니다 |

## 화면마다 가장 작은 것

폭 320, 360, 390, 430, 768에서 재어 가장 나쁜 값을 적었습니다. 문장 속의 링크는 글줄을 따르고, 여럿이 붙어 있는 출처는 높이 ${LIMITS.source} 이상입니다. 글자의 대비는 작은 글자 ${LIMITS.ratio}:1, 크게 찍은 말(24px 이상, 굵으면 18.7px 이상) ${LIMITS.large}:1이 문턱입니다.

| 화면 | 옆으로 넘침 | 가장 낮은 단추와 줄 | 가장 작은 글자 | 가장 옅은 작은 글자 | 가장 옅은 큰 글자 |
|---|---|---|---|---|---|
${worst.map((w) => `| ${w.name} | ${w.over} | ${w.tap.toFixed(0)}px | ${Number(w.text.toFixed(1))}px | ${w.ratio.toFixed(1)}:1 | ${Number.isFinite(w.big) ? `${w.big.toFixed(1)}:1` : ""} |`).join("\n")}

## 느린 휴대폰에서

CPU를 네 배 느리게, 망을 느린 4G(1.6Mbps, 왕복 150ms)로 묶고 첫 화면을 세 번 열어 가운데 값을 적었습니다.

| | |
|---|---|
| 가장 큰 것이 보일 때까지 | ${(middle((r) => r.lcp) / 1000).toFixed(1)}초 |
| 뜨는 동안 화면이 밀린 정도(CLS) | ${middle((r) => r.cls).toFixed(3)} |
| 받는 양 | ${middle((r) => r.kb)}KB |
| 스티커를 끌어 떼는 동안 그림 사이의 틈(95%) | ${middle((r) => r.frame).toFixed(0)}ms |
`;
await mkdir(path.join(ROOT, "docs"), { recursive: true });
await writeFile(path.join(ROOT, "docs/phone.md"), md, "utf8");
console.log(md);
