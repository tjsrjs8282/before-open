import { expect, test } from "@playwright/test";
import { at, cut, inside, LONG, on, settle } from "./help";

const SIZES = [
  [320, 568],
  [360, 740],
  [375, 667],
  [390, 844],
  [430, 932],
  [768, 1024],
  [820, 1180],
  [1024, 768],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
] as const;
const PAGES = ["/", at(LONG), "/k", "/k/robot-vacuum", "/q/home-vacuums-best-robot-vacuum", "/how", "/my"];

for (const [width, height] of SIZES) {
  test(`${width}×${height} 에서 옆으로 넘치지 않는다`, async ({ page }) => {
    await on(page, "2026-12-24");
    await page.setViewportSize({ width, height });
    for (const path of PAGES) {
      await page.goto(path);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(wide, path).toBeLessThanOrEqual(0);
    }
    await page.goto(at(LONG));
    await cut(page);
    await page.getByRole("button", { name: "돌려보내기" }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), "속").toBeLessThanOrEqual(0);
    await expect(inside(page)).toBeVisible();
    await page.goto("/");
    for (const name of ["받은 답 넣어 보기", "내 상자에 붙이기"]) {
      await page.getByRole("button", { name }).click();
      const dialog = page.getByRole("dialog", { name });
      await expect(dialog).toBeVisible();
      const over = await dialog.evaluate((el) => [...el.querySelectorAll("*")].filter((x) => x.getBoundingClientRect().width > 0 && (x.getBoundingClientRect().right > innerWidth + 0.5 || x.getBoundingClientRect().left < -0.5)).map((x) => `${x.tagName} ${x.textContent?.slice(0, 20)}`));
      expect(over, name).toEqual([]);
      await dialog.getByRole("button", { name: "닫기" }).click();
      await expect(dialog).toHaveCount(0);
    }
  });
}

for (const [width, height] of [
  [360, 740],
  [375, 667],
  [390, 844],
  [430, 932],
  [820, 1180],
  [1024, 768],
  [1180, 820],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
] as const) {
  test(`${width}×${height} 첫 화면에 송장 · 스티커 · 칼이 모두 들어온다`, async ({ page }) => {
    await on(page, "2026-12-24");
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const knife = (await page.getByRole("button", { name: "상자 뜯기" }).boundingBox())!;
    expect(knife.y + knife.height).toBeLessThanOrEqual(height);
    const sticker = (await page.locator('[data-live="true"]').first().boundingBox())!;
    expect(sticker.y + sticker.height).toBeLessThanOrEqual(knife.y + 4);
  });
}

test("넓은 화면에서 스티커가 서로의 말을 가리지 않는다", async ({ page }) => {
  await on(page, "2026-12-24");
  for (const [width, height] of [
    [1180, 820],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await settle(page);
    // 말의 네 귀퉁이와 가운데를 짚었을 때 맨 위에 있는 것이 그 스티커인가
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll("[data-sticker]")].flatMap((el) => {
        const q = el.querySelector("blockquote")!;
        const range = document.createRange();
        range.selectNodeContents(q);
        const r = range.getBoundingClientRect();
        const spots = [
          [r.left + 3, r.top + 3],
          [r.right - 3, r.top + 3],
          [r.left + 3, r.bottom - 3],
          [r.left + r.width / 2, r.top + r.height / 2],
        ] as const;
        return spots.filter(([x, y]) => document.elementFromPoint(x, y)?.closest("[data-sticker]") !== el).map(() => q.textContent);
      }),
    );
    expect(hidden, `${width}×${height}`).toEqual([]);
  }
});

test("내용이 짧아도 발은 화면 맨 아래에 있고, 속의 띠는 아래 칸과 양 끝이 맞는다", async ({ page }) => {
  await on(page, "2026-12-24");
  await page.setViewportSize({ width: 1920, height: 1400 });
  await page.goto("/my");
  const foot = (await page.locator("footer").boundingBox())!;
  expect(Math.round(foot.y + foot.height)).toBe(1400);
  await page.goto("/");
  await cut(page);
  const [bar, slip] = [(await inside(page).getByText("견본전자 클린봇 R10 Ultra").first().boundingBox())!, (await page.getByRole("heading", { name: "돌려보낼 수 있는 마지막 날" }).boundingBox())!];
  expect(Math.abs(bar.x - slip.x)).toBeLessThanOrEqual(1);
});

test("닫는 따옴표와 뒤에 붙은 토씨가 다른 줄로 갈라지지 않는다", async ({ page }) => {
  await on(page, "2026-12-25");
  const split = () =>
    page.evaluate(() => {
      const out: string[] = [];
      const range = document.createRange();
      const top = (n: Node, i: number) => {
        range.setStart(n, i);
        range.setEnd(n, i + 1);
        return range.getBoundingClientRect();
      };
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
        if (!n.parentElement?.offsetParent) continue;
        for (const m of n.data.matchAll(/[’”](?=[가-힣])/g)) {
          const quote = top(n, m.index);
          if (quote.height > 0 && top(n, m.index + 1).top > quote.top + quote.height / 2) out.push(n.data.slice(Math.max(0, m.index - 10), m.index + 8));
        }
      }
      return out;
    });
  for (const width of [320, 344, 360, 375, 390, 430, 540, 768, 820, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/k", "/q/home-vacuums-best-robot-vacuum", "/how", "/"]) {
      await page.goto(path);
      expect(await split(), `${path} ${width}`).toEqual([]);
    }
    await cut(page);
    expect(await split(), `속 ${width}`).toEqual([]);
  }
});

test("스티커의 말이 칸 밖으로 넘치지 않는다", async ({ page }) => {
  await on(page, "2026-12-24");
  const boxes = await page.request.get("/data/index.json").then((r) => r.json() as Promise<{ boxes: { s: string }[] }>);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const { s } of boxes.boxes) {
      await page.goto(at(s, "?ai=none"));
      const over = await page.evaluate(() =>
        [...document.querySelectorAll("[data-sticker] blockquote")].filter((q) => q.scrollHeight > q.clientHeight + 1 || q.scrollWidth > q.clientWidth + 1).map((q) => q.textContent),
      );
      expect(over, `${s} ${width}`).toEqual([]);
    }
  }
});
