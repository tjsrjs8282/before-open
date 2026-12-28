// 다시 올 까닭 — 뜯어 둔 상자가 있는 사람이 다시 왔을 때와, 이번 주에 새로 붙은 말.

import { expect, type Page, test } from "@playwright/test";
import { inside, LEAD, live, LONG, on } from "./help";

const keep = (page: Page, boxes: unknown[]) => page.addInitScript((value) => localStorage.setItem("before-open:boxes", value), JSON.stringify(boxes));
const bot = { slug: LEAD, name: "견본전자 클린봇 R10 Ultra", ai: "chatgpt", day: "2026-12-24", week: "2026-12-20", decided: null };
const chair = { slug: LONG, name: "예시하우스 허리 T80 블랙 에디션 헤드레스트 포함형", ai: null, day: "2026-12-10", week: "2026-12-20", decided: "back" };
const say = (page: Page) => page.getByRole("heading", { level: 1 });

test.beforeEach(async ({ page }) => on(page, "2026-12-24"));

test("뜯은 뒤에 새로 붙은 말이 있으면 첫머리에서 알려 준다", async ({ page }) => {
  await keep(page, [{ ...bot, week: "2026-12-13" }]);
  await page.goto("/");
  await expect(say(page)).toHaveText("뜯어 둔 견본전자 클린봇 R10 Ultra에‘다만’이 새로 2장 붙었습니다.");
  await say(page).getByRole("link").click();
  await expect(page).toHaveURL("/my");
});

test("새 말이 없으면 가장 가까운 반품 날짜를, 정한 뒤에는 상자 수를 말한다", async ({ page }) => {
  await keep(page, [bot, chair]);
  await page.goto("/");
  await expect(say(page)).toHaveText("견본전자 클린봇 R10 Ultra,반품은 12월 31일(목)까지 7일 남았습니다.");
});
test("모두 정했으면 새 말이 붙었는지 보라고 한다", async ({ page }) => {
  await keep(page, [{ ...bot, decided: "keep" }, chair]);
  await page.goto("/");
  await expect(say(page)).toHaveText("뜯어 둔 상자가 2개 있습니다.새 ‘다만’이 붙었는지 볼까요?");
});

test("이번 주에 새로 붙은 말을 누르면 그 말이 맨 앞에 붙은 상자로 간다", async ({ page }) => {
  await page.goto("/");
  const fresh = page.getByRole("region", { name: /^12월 20일에 새로 붙은 ‘다만’ \d+장$/ });
  await expect(fresh).toContainText("다음은 12월 27일(일)입니다.");
  const first = fresh.getByRole("link").first();
  const quote = (await first.locator("span").textContent())!;
  await first.click();
  await expect(page).toHaveURL(/\/b\/.+\?since=2026-12-13$/);
  await expect(live(page)).toContainText("새로 나온 말");
  await expect(live(page)).toContainText(quote);
});

test("명세서를 누르면 속의 그 자리로 바로 간다", async ({ page }) => {
  await page.goto("/");
  const slip = page.getByRole("region", { name: "이 상자 안에 든 것" });
  await slip.getByRole("button", { name: /판매자에게 보낼 반품 글/ }).click();
  await expect(inside(page)).toBeVisible();
  await expect(page.getByRole("button", { name: "돌려보내기" })).toBeInViewport();
  await page.goBack();
  await slip.getByRole("button", { name: /뜯어도 반품되는 까닭/ }).click();
  await expect(inside(page).getByText("다만, 재화등의 내용을 확인하기 위하여 포장 등을 훼손한 경우는 제외한다.")).toBeInViewport();
});

test("반품 글과 주문 목록은 처음 받은 HTML 에도 들어 있다", async ({ request }) => {
  const html = await (await request.get("/")).text();
  for (const words of ["반품을 신청합니다", "전자상거래법 제17조", "쿠팡 주문 목록", "이 상자 안에 든 것", "뜯어도 됩니다"]) expect(html, words).toContain(words);
});
