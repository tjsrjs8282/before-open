// 안 될 때를 하나씩 일으켜 보고, 화면이 그렇다고 말하는지 본다. 말은 lib/trouble.ts 에 있다.

import { expect, type Page, type Route, test } from "@playwright/test";
import { AI } from "../lib/daman/ai";
import { GIVE_UP_MS, SLOW_MS, TROUBLE } from "../lib/trouble";
import { at, cut, inside, LEAD, lid, live, on, stickers } from "./help";
import { LIMITS, measure } from "./measure";

const OTHER = /보기가전 스톰 V7/;
const pick = (page: Page) => page.getByRole("dialog", { name: "무엇이 왔나요?" });
const openPicker = (page: Page) => page.getByRole("button", { name: /품명/ }).click();
const choose = async (page: Page) => {
  await pick(page).getByLabel("이름으로 좁히기").fill("스톰v7");
  await pick(page).getByRole("button", { name: OTHER }).click();
};

/** 12월 20일에 잰 답까지 보고 뜯어 둔 상자 하나 */
const keepBox = (page: Page) =>
  page.addInitScript(
    (value) => localStorage.setItem("before-open:boxes", value),
    JSON.stringify([{ slug: LEAD, name: "견본전자 클린봇 R10 Ultra", ai: "chatgpt", day: "2026-12-24", week: "2026-12-20", decided: null }]),
  );

/** 답을 붙들고 있다가 놓으라고 할 때 보낸다 */
const hold = () => {
  const held: Route[] = [];
  let open = false;
  return {
    route: async (route: Route) => {
      if (open) return route.continue();
      held.push(route);
    },
    release: async () => {
      open = true;
      await Promise.all(held.splice(0).map((r) => r.continue().catch(() => {})));
    },
  };
};

test.describe("물건 목록", () => {
  test("끝내 안 오면 기다리게 두지 않고 다시 받게 한다", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-24T10:00:00+09:00") });
    const list = hold();
    await page.route("**/data/index.json", list.route);
    await page.goto("/");
    await openPicker(page);
    await expect(pick(page).getByRole("status")).toHaveText(TROUBLE.listWait);
    await page.clock.fastForward(SLOW_MS + 100);
    await expect(pick(page).getByRole("status")).toHaveText(TROUBLE.slow);
    await page.clock.fastForward(GIVE_UP_MS);
    await expect(pick(page).getByRole("alert")).toContainText(TROUBLE.listFail);
    await list.release();
    await pick(page).getByRole("button", { name: TROUBLE.listAgain }).click();
    await expect(pick(page).getByRole("button", { name: /견본전자 클린봇/ })).toBeVisible();
  });

  test("인터넷이 끊겨 못 받았으면, 돌아왔을 때 누르지 않아도 다시 받는다", async ({ page, context }) => {
    await on(page, "2026-12-24");
    await page.goto("/", { waitUntil: "networkidle" });
    await context.setOffline(true);
    await openPicker(page);
    await expect(pick(page)).toContainText(TROUBLE.offlineList);
    await context.setOffline(false);
    await expect(pick(page).getByRole("button", { name: /견본전자 클린봇/ })).toBeVisible();
  });

  test("요청이 오류로 끝나면 바로 말하고 다시 받게 한다", async ({ page }) => {
    await on(page, "2026-12-24");
    let fail = true;
    await page.route("**/data/index.json", (route) => (fail ? route.fulfill({ status: 500, body: "" }) : route.continue()));
    await page.goto("/");
    await openPicker(page);
    await expect(pick(page).getByRole("alert")).toContainText(TROUBLE.listFail);
    fail = false;
    await pick(page).getByRole("button", { name: TROUBLE.listAgain }).click();
    await expect(pick(page).getByRole("button", { name: /견본전자 클린봇/ })).toBeVisible();
  });

  test("찾는 이름이 없으면 반품 마감과 물건 종류를, 목록에 없는 제품이면 그래도 볼 것을 준다", async ({ page }) => {
    await on(page, "2026-12-24");
    await page.goto("/");
    await openPicker(page);
    await pick(page).getByLabel("이름으로 좁히기").fill("냉장고");
    await expect(pick(page).getByRole("status")).toHaveText(TROUBLE.noName("냉장고"));
    await expect(pick(page)).toContainText(TROUBLE.noNameDue("12월 31일(목)"));
    // 이름을 지우지 않고도 바로 아래에서 고른다
    await pick(page).getByRole("button", { name: "로봇청소기", exact: true }).click();
    await pick(page).getByRole("button", { name: "여기 없는 로봇청소기입니다" }).click();
    await expect(page).toHaveURL(/\/b\/any--robot-vacuum\?ai=naver-tab$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("로봇청소기");
    await expect(live(page)).toContainText("어느 로봇청소기에나 붙는 말");
    await expect(live(page)).toContainText("로봇청소기는 문턱이 2cm를 넘으면 넘지 못할 수 있습니다.");
  });

  test("받은 날이 오래돼 마감이 지났으면 그 날짜는 말하지 않는다", async ({ page }) => {
    await on(page, "2026-12-24");
    await page.goto(at(LEAD, "?d=2026-12-01"));
    await openPicker(page);
    await pick(page).getByLabel("이름으로 좁히기").fill("냉장고");
    await expect(pick(page).getByRole("status")).toHaveText(TROUBLE.noName("냉장고"));
    await expect(pick(page)).not.toContainText("돌려보낼 수 있습니다");
  });
});

test.describe("다음 상자", () => {
  test("늦게 오면 어느 상자를 기다리는지 말하고, 앞 상자는 뜯지 못하게 흐려 둔다", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-24T10:00:00+09:00") });
    await page.goto("/");
    await openPicker(page);
    const box = hold();
    await page.route((url) => url.pathname.startsWith("/b/"), box.route);
    await choose(page);
    await page.clock.fastForward(500);
    await expect(lid(page).getByRole("button", { name: /품명/ })).toContainText("보기가전 스톰 V7");
    await expect(lid(page).getByText(TROUBLE.boxWait)).toBeVisible();
    await expect(lid(page).locator("[data-tape]")).toHaveAttribute("inert", "");
    await page.clock.fastForward(SLOW_MS);
    await expect(lid(page).getByText(TROUBLE.slow)).toBeVisible();
    await box.release();
    await expect(page).toHaveURL(/%EC%8A%A4%ED%86%B0-v7/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("보기가전 스톰 V7");
    await expect(lid(page).getByText(TROUBLE.slow)).toHaveCount(0);
  });

  test("끝내 안 오면 기다리게 두지 않고, 그만두거나 다시 가져오게 한다", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-24T10:00:00+09:00") });
    await page.goto("/");
    const box = hold();
    // 화면을 옮기며 받는 것만 붙든다. 새로 여는 것은 보낸다
    await page.route((url) => url.pathname.startsWith("/b/"), (route) => (route.request().isNavigationRequest() ? route.continue() : box.route(route)));
    await openPicker(page);
    await choose(page);
    await page.clock.fastForward(GIVE_UP_MS + 500);
    const told = lid(page).getByRole("alert");
    await expect(told).toContainText(TROUBLE.boxFail);
    const { small, faint, tiny, over } = await page.evaluate(measure, LIMITS);
    expect([small, faint, tiny, over]).toEqual([[], [], [], 0]);
    // 그만두면 보던 상자가 그대로 돌아온다
    await told.getByRole("button", { name: TROUBLE.boxStay }).click();
    await expect(told).toHaveCount(0);
    await expect(lid(page).getByRole("button", { name: /품명/ })).toContainText("견본전자 클린봇 R10 Ultra");
    await expect(lid(page).locator("[data-tape]")).not.toHaveAttribute("inert", "");
    // 다시 골라 또 안 오면, 다시 가져오기로 새로 받는다
    await openPicker(page);
    await choose(page);
    await page.clock.fastForward(GIVE_UP_MS + 500);
    await told.getByRole("button", { name: TROUBLE.boxAgain }).click();
    await expect(page).toHaveURL(/%EC%8A%A4%ED%86%B0-v7/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("보기가전 스톰 V7");
  });

  test("인터넷이 끊긴 채 골라도 화면을 잃지 않고, 연결되면 저절로 열린다", async ({ page, context }) => {
    await on(page, "2026-12-24");
    await page.goto("/", { waitUntil: "networkidle" });
    await openPicker(page);
    await expect(pick(page).getByRole("button", { name: /견본전자 클린봇/ })).toBeVisible();
    await context.setOffline(true);
    await choose(page);
    await expect(lid(page).getByText(TROUBLE.offlineBox)).toBeVisible();
    await expect(page.getByText(TROUBLE.offline)).toBeVisible();
    await context.setOffline(false);
    await expect(page).toHaveURL(/%EC%8A%A4%ED%86%B0-v7/);
    await expect(page.getByText(TROUBLE.offline)).toHaveCount(0);
  });

  test("인터넷이 끊겨도 펴 둔 상자는 그대로 뜯는다", async ({ page, context }) => {
    await on(page, "2026-12-24");
    await page.goto(at(LEAD), { waitUntil: "networkidle" });
    await context.setOffline(true);
    await expect(page.getByText(TROUBLE.offline)).toBeVisible();
    await cut(page);
    await expect(inside(page)).toContainText("돌려보낼 수 있는 마지막 날");
  });
});

test("새 답을 아흐레 넘게 못 받아 왔으면 어디까지 본 것인지 적는다", async ({ page }) => {
  await keepBox(page);
  await on(page, "2026-12-24");
  await page.goto("/");
  await expect(live(page)).toBeVisible();
  await expect(page.getByText(TROUBLE.stale("2026-12-20"))).toHaveCount(0);
  await on(page, "2027-01-05");
  await page.goto("/");
  await expect(page.getByText(TROUBLE.stale("2026-12-20"))).toBeVisible();
  await page.goto("/my");
  await expect(page.getByText(TROUBLE.newsStale("2026-12-20"))).toBeVisible();
  // 검색에서 바로 들어오는 화면에도 한 번씩만
  for (const path of ["/k", "/k/robot-vacuum", "/q/home-vacuums-best-robot-vacuum", "/how"]) {
    await page.goto(path);
    await expect(page.getByText(TROUBLE.stale("2026-12-20"))).toHaveCount(1);
  }
  await on(page, "2026-12-24");
  await page.goto("/k");
  await expect(page.getByText(TROUBLE.stale("2026-12-20"))).toHaveCount(0);
});

test("목록에서 누른 줄이 늦게 오면 그 줄에 가져오는 중이라고, 더 늦으면 느리다고 적는다", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-24T10:00:00+09:00") });
  const box = hold();
  await page.route((url) => url.pathname.startsWith("/b/") || url.pathname.startsWith("/k/"), box.route);
  await page.goto("/k");
  const row = page.getByRole("main").getByRole("link", { name: /^로봇청소기/ });
  await row.click();
  await page.clock.fastForward(500);
  await expect(row).toContainText(TROUBLE.rowWait);
  await page.clock.fastForward(SLOW_MS);
  await expect(row).toContainText(TROUBLE.rowSlow);
  await box.release();
  await expect(page).toHaveURL("/k/robot-vacuum");
});

test("물어본 곳이 권한 적 없는 제품이면 다른 곳의 말만 붙였다고 적는다", async ({ page }) => {
  await on(page, "2026-12-24");
  await page.goto(at("sample-가나다-뷰-27q", "?ai=naver-tab"));
  await expect(lid(page).getByText(TROUBLE.noRecord(`${AI["naver-tab"].name}${AI["naver-tab"].josa}`))).toBeVisible();
  await expect(stickers(page)).toHaveCount(2);
});

test("‘다만’이 한 번도 없던 제품은 목록에 빈 스티커라고 적히고, 빈 스티커가 붙는다", async ({ page }) => {
  await on(page, "2026-12-24");
  await page.goto("/");
  await openPicker(page);
  await pick(page).getByLabel("이름으로 좁히기").fill("구석봇");
  await pick(page).getByRole("button", { name: "가나다 구석봇 C5 빈 스티커" }).click();
  await expect(live(page)).toContainText("3곳이 6번 권하면서 비워 둔 칸");
  await expect(live(page)).toContainText("흠이 없다는 뜻은 아닙니다.");
  await live(page).getByRole("button", { name: "빈 스티커 떼기" }).click();
  await expect(live(page)).toContainText("어느 로봇청소기에나 붙는 말");
  await cut(page);
  await expect(inside(page)).toContainText("3곳이 6번 권하면서 ‘다만’을 한 번도 적지 않았습니다.");
});

test("내 상자: 찾는 중인 것과 못 찾은 것과 없는 것을 가려 적는다", async ({ page }) => {
  await keepBox(page);
  await on(page, "2026-12-24");
  let mode: "hold" | "fail" | "ok" = "hold";
  const list = hold();
  await page.route("**/data/index.json", (route) => (mode === "hold" ? list.route(route) : mode === "fail" ? route.fulfill({ status: 503, body: "" }) : route.continue()));
  await page.goto("/my");
  await expect(page.getByText(TROUBLE.newsWait)).toBeVisible();
  mode = "fail";
  await page.reload();
  await expect(page.getByRole("alert").filter({ hasText: TROUBLE.newsFail })).toBeVisible();
  mode = "ok";
  await page.getByRole("button", { name: TROUBLE.newsAgain }).click();
  await expect(page.getByText(TROUBLE.noNews("2026-12-20"))).toBeVisible();
});

test("복사가 막힌 브라우저에서는 손으로 복사하는 법을 말한다", async ({ page }) => {
  await on(page, "2026-12-24");
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("막힘")) } }));
  await page.goto("/");
  await cut(page);
  await page.getByRole("button", { name: "돌려보내기" }).click();
  await page.getByRole("button", { name: "글 복사하기" }).click();
  await expect(inside(page).getByText(TROUBLE.noCopy)).toBeVisible();
});

test.describe("스크립트가 막힌 브라우저", () => {
  test.use({ javaScriptEnabled: false });
  test("뜯을 수 없다고 말하고 속까지 펴서 보여 준다", async ({ page }) => {
    await page.goto(at(LEAD));
    // getByText 는 noscript 안을 보지 않는다
    await expect(page.locator("noscript p")).toHaveText(TROUBLE.noScript);
    await expect(page.locator("noscript p")).toBeVisible();
    await expect(page.getByText("걸레를 말리는 동안 소음이 두 시간 넘게 이어집니다.").last()).toBeVisible();
    await expect(page.getByText("뜯어도 됩니다")).toBeVisible();
  });
});

test("없는 주소는 목록으로 이어 준다", async ({ page }) => {
  const res = await page.goto("/b/no-such-box");
  expect(res!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("주소가 잘못 적힌 상자입니다");
  await expect(page.getByText(TROUBLE.noAddress)).toBeVisible();
  await page.getByRole("link", { name: "물건 목록에서 찾기" }).click();
  await expect(page).toHaveURL("/k");
});

test("화면이 멈추면 그렇다고 말하고, 다시 해 보면 상자가 돌아온다", async ({ page }) => {
  await on(page, "2026-12-24");
  // 화면을 그리다가 오류가 나게 한다
  await page.addInitScript(() => {
    const real = window.matchMedia;
    let broken = true;
    window.matchMedia = (query) => {
      if (broken) throw new Error("일부러 멈춤");
      return real.call(window, query);
    };
    window.addEventListener("고침", () => (broken = false));
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("상자를 열다가 멈췄습니다");
  await expect(page.getByText(TROUBLE.broken)).toBeVisible();
  await expect(page.getByRole("button", { name: "처음으로" })).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("고침")));
  await page.getByRole("button", { name: "다시 해 보기" }).click();
  await expect(live(page)).toBeVisible();
  await expect(stickers(page)).toHaveCount(6);
});
