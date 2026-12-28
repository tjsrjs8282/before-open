// 손가락과 눈 — 누르는 것이 너무 작지 않은지, 글자가 바탕에 묻히지 않는지 휴대폰 크기에서 잰다.

import { expect, type Page, test } from "@playwright/test";
import { at, cut, LEAD, LONG, on, settle } from "./help";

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
  await page.getByRole("button", { name: "내 상자에 붙이기" }).click();
  await expect(page.getByRole("dialog").getByRole("status")).toContainText("사진은 이 기기에서만 다룹니다.");
};
const SCREENS: [string, string, ((page: Page) => Promise<void>)?][] = [
  ["첫 화면", "/"],
  ["받은 답", "/", paste],
  ["내 상자에 붙이기", "/", photo],
  ["긴 이름", at(LONG)],
  ["상자 속", at(LEAD), back],
  ["물건 고르기", "/", pick],
  ["물건 목록", "/k"],
  ["물건", "/k/robot-vacuum"],
  ["질문", LIST],
  ["센 방법", "/how", async (page) => {
    for (const box of await page.locator("#asked summary").all()) await box.click();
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
      const { small, faint, tiny } = await page.evaluate(() => {
        // 견본이라고 알리는 띠(role=note)는 진짜 자료로 도는 화면에는 없다
        const seen = (el: Element) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" && !el.closest("[hidden], [inert], noscript, [role=note]");
        };
        const label = (el: Element) => (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 30);

        // 단추와 줄은 44px, 여럿이 붙어 있는 출처는 28px. 문장 속의 링크는 글줄을 따른다
        const small = [...document.querySelectorAll("a, button, input, summary, textarea")].filter(seen).flatMap((el) => {
          if (getComputedStyle(el).display === "inline") return [];
          const { height } = (el.closest("label") ?? el).getBoundingClientRect();
          return height < (el.matches('[class*="_out"]') ? 28 : 43.5) ? [`${label(el)} ${height.toFixed(1)}px`] : [];
        });

        const light = (rgb: number[]) => {
          const [r, g, b] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const parse = (color: string) => {
          const n = color.match(/[\d.]+/g)!.map(Number);
          return { rgb: n.slice(0, 3), alpha: n[3] ?? 1 };
        };
        const over = (top: ReturnType<typeof parse>, under: number[]) => top.rgb.map((v, i) => v * top.alpha + under[i]! * (1 - top.alpha));
        const KRAFT = [204, 164, 113]; // 골판지 그림의 평균색
        const TAPE = [166, 113, 52];
        const behind = (el: Element): number[] => {
          if (el.closest("[data-tape]")) return TAPE;
          const layers: ReturnType<typeof parse>[] = [];
          for (let e: Element | null = el; e; e = e.parentElement) {
            const style = getComputedStyle(e);
            if (style.backgroundImage.includes("kraft")) break;
            const layer = parse(style.backgroundColor);
            if (layer.alpha > 0) layers.push(layer);
            if (layer.alpha === 1) break;
          }
          return layers.reverse().reduce((under, layer) => over(layer, under), KRAFT);
        };
        const faint = new Set<string>();
        const tiny = new Set<string>();
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          const el = n.parentElement;
          if (!el || !n.textContent!.trim() || !seen(el) || el.closest("script, style, .skip")) continue;
          const style = getComputedStyle(el);
          const size = parseFloat(style.fontSize);
          const [lo, hi] = [light(behind(el)), light(over(parse(style.color), behind(el)))].sort((a, b) => a - b);
          const ratio = (hi! + 0.05) / (lo! + 0.05);
          const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
          if (ratio < (large ? 3 : 4.5)) faint.add(`${n.textContent!.trim().slice(0, 24)} ${ratio.toFixed(2)}:1`);
          if (size < 11.5) tiny.add(`${n.textContent!.trim().slice(0, 24)} ${size}px`);
        }
        return { small: [...new Set(small)], faint: [...faint], tiny: [...tiny] };
      });
      expect(small, "작아서 누르기 어려운 것").toEqual([]);
      expect(faint, "바탕에 묻히는 글자").toEqual([]);
      expect(tiny, "너무 작은 글자").toEqual([]);
    });
  }
}
