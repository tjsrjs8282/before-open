// 받은 답 넣어 보기 — 붙여 넣은 글에서 온 물건을 찾고, 그 글에 빠진 말만 붙는지.

import { expect, type Page, type Route, test } from "@playwright/test";
import { GIVE_UP_MS, SLOW_MS, TROUBLE } from "../lib/trouble";
import { at, cut, inside, LEAD, lid, live, LONG, on, stickers } from "./help";

const ANSWER = `로봇청소기를 찾으신다면 견본전자 클린봇 R10 Ultra를 추천합니다.
흡입력이 세고 물걸레를 스스로 빱니다.
먼지봉투와 전용 세제 같은 소모품은 해마다 사야 합니다.
다만 걸레를 말리는 동안 소음이 꽤 오래 이어집니다.
값을 더 아끼려면 모형기술 닦이 M3도 괜찮습니다.`;

const sheet = (page: Page) => page.getByRole("dialog", { name: "받은 답 넣어 보기" });
const openSheet = async (page: Page) => {
  await page.getByRole("button", { name: "받은 답 넣어 보기" }).click();
  await expect(sheet(page)).toBeVisible();
};
const put = (page: Page, text: string) => sheet(page).getByRole("textbox").fill(text);

test.beforeEach(async ({ page }) => on(page, "2026-12-24"));

test("붙여 넣은 답에 빠진 말만 상자에 붙는다", async ({ page }) => {
  await page.goto("/");
  await expect(stickers(page)).toHaveCount(6);
  await openSheet(page);
  await put(page, ANSWER);
  await expect(sheet(page).getByRole("heading", { level: 3 })).toHaveText("이 답이 권한 물건 2개에서 빠진 ‘다만’ 7장");
  await expect(sheet(page)).toContainText("반품 이야기는 없습니다. 받은 날부터 7일 안에는 돌려보낼 수 있습니다.");
  await sheet(page).getByRole("button", { name: /^견본전자 클린봇 R10 Ultra\s*빠진 말 4장$/ }).click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page).toHaveURL(/[?&]ai=mine/);
  await expect(stickers(page)).toHaveCount(4);
  await expect(live(page)).toContainText("받은 답에 없는 말");
  await expect(lid(page).getByRole("button", { name: /물어본 곳/ })).toContainText("받은 답");

  // 속에서는 이미 들은 말과 빠진 말을 가려 적는다
  await cut(page);
  await expect(inside(page).getByText("받은 답에 없는 말")).toHaveCount(4);
  await expect(inside(page).getByText("받은 답에도 있는 말")).toHaveCount(2);
  await expect(inside(page)).toContainText("받은 날부터 7일이라는 말은 받은 답에 없었습니다.");
});

test("답이 권한 다른 물건을 고르면 그 상자로 간다", async ({ page }) => {
  await page.goto("/?d=2026-12-23");
  await openSheet(page);
  await put(page, ANSWER);
  await sheet(page).getByRole("button", { name: /모형기술 닦이 M3/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("모형기술 닦이 M3");
  await expect(page).toHaveURL(/ai=mine&d=2026-12-23/);
  await expect(live(page)).toContainText("받은 답에 없는 말");
});

test("글은 이 기기를 떠나지 않고 적어 두지도 않는다. 새로 고쳐도 견준 것은 그대로다", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => sent.push(`${decodeURIComponent(r.url())} ${r.postData() ?? ""}`));
  await page.goto("/");
  await openSheet(page);
  await put(page, ANSWER);
  await sheet(page).getByRole("button", { name: /견본전자 클린봇 R10 Ultra/ }).click();
  await expect(stickers(page)).toHaveCount(4);
  await page.reload();
  await expect(stickers(page)).toHaveCount(4);
  const kept = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
  for (const line of ANSWER.split("\n")) {
    expect(sent.filter((x) => x.includes(line.slice(0, 20)))).toEqual([]);
    expect(kept).not.toContain(line);
  }
});

test("견준 답이 없는 탭에서 그 주소를 열면 여섯 곳의 말이 모두 붙는다", async ({ page }) => {
  await page.goto(at(LEAD, "?ai=mine"));
  await expect(stickers(page)).toHaveCount(6);
  await expect(lid(page).getByRole("button", { name: /물어본 곳/ })).toContainText("고르기");
});

test("받은 답이 없으면 보기 글로 해 볼 수 있고, 물어본 곳에서도 들어온다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /물어본 곳/ }).click();
  await page.getByRole("dialog", { name: "어느 AI한테 물어봤나요?" }).getByRole("button", { name: /받은 답 붙여 넣기/ }).click();
  await sheet(page).getByRole("button", { name: "받은 답이 없으면 보기 글로" }).click();
  await expect(sheet(page).getByRole("textbox")).toHaveValue(/^\[보기 글입니다\. AI가 쓴 답이 아닙니다\]/);
  await sheet(page).getByRole("button", { name: /^견본전자 클린봇 R10 Ultra\s*빠진 말 6장$/ }).click();
  await expect(stickers(page)).toHaveCount(6);
  await expect(live(page)).toContainText("받은 답에 없는 말");
});

test("빠진 말이 없으면 뗄 것도 없다고 적는다", async ({ page }) => {
  await page.goto("/");
  await openSheet(page);
  // 견본의 이 의자에 붙은 말은 하나뿐이다 — 그 말을 그대로 한 답
  const box = (await (await page.request.get("/data/box/office-chair")).json()) as { slug: string; damans: { lead: { quote: string } }[] }[];
  await put(page, `예시하우스 허리 T80 블랙 에디션 헤드레스트 포함형을 추천합니다. 다만 ${box.find((b) => b.slug === LONG)!.damans[0]!.lead.quote}`);
  await sheet(page).getByRole("button", { name: /빠진 말 없음$/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("허리 T80");
  await expect(stickers(page)).toHaveCount(0);
  await expect(lid(page)).toContainText("여섯 곳이 한 말이 받은 답에 모두 있습니다.");
});

test.describe("안 될 때", () => {
  test("짧은 글과 아는 제품이 없는 글", async ({ page }) => {
    await page.goto("/");
    await openSheet(page);
    await put(page, "클린봇 추천");
    await expect(sheet(page).getByRole("status")).toHaveText(TROUBLE.shortAnswer);
    await put(page, "냉장고는 용량이 넉넉한 것으로 고르시고, 설치할 자리를 먼저 재 보세요. 문이 열리는 쪽도 보셔야 합니다.");
    await expect(sheet(page).getByRole("status")).toHaveText(TROUBLE.noProduct);
  });

  test("브라우저가 붙여 넣기를 막으면 손으로 넣는 법을 말한다", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: { readText: () => Promise.reject(new DOMException("no", "NotAllowedError")) } });
    });
    await page.goto("/");
    await openSheet(page);
    await sheet(page).getByRole("button", { name: "붙여 넣기", exact: true }).click();
    await expect(sheet(page).getByRole("status")).toHaveText(TROUBLE.noPaste);
  });

  test("제품 이름 목록을 못 받으면 그렇다고 하고 다시 받게 한다", async ({ page }) => {
    let fail = true;
    await page.route("**/data/index.json", (route) => (fail ? route.fulfill({ status: 500, body: "" }) : route.continue()));
    await page.goto("/");
    await openSheet(page);
    await put(page, ANSWER);
    await expect(sheet(page).getByRole("status")).toContainText(TROUBLE.listFail);
    fail = false;
    await sheet(page).getByRole("button", { name: TROUBLE.listAgain }).click();
    await expect(sheet(page).getByRole("button", { name: /견본전자 클린봇 R10 Ultra/ })).toBeVisible();
  });

  test("붙은 말을 못 받아도 온 물건은 고를 수 있다", async ({ page }) => {
    await page.route("**/data/box/**", (route) => route.abort());
    await page.goto("/");
    await openSheet(page);
    await put(page, ANSWER);
    await expect(sheet(page).getByRole("status")).toContainText(TROUBLE.shelfFail);
    await sheet(page).getByRole("button", { name: /^견본전자 클린봇 R10 Ultra\s*6장$/ }).click();
    await expect(stickers(page)).toHaveCount(4);
  });

  test("화면 조각이 늦으면 느리다고 하고, 끝내 안 오면 다시 누르게 한다", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-24T10:00:00+09:00") });
    await page.goto("/", { waitUntil: "networkidle" });
    const held: Route[] = [];
    await page.route("**/_next/static/**", (route) => void held.push(route));
    await page.getByRole("button", { name: "받은 답 넣어 보기" }).click();
    await expect(lid(page).getByText(TROUBLE.toolWait)).toBeVisible();
    await page.clock.fastForward(SLOW_MS + 100);
    await expect(lid(page).getByText(TROUBLE.slow)).toBeVisible();
    await page.clock.fastForward(GIVE_UP_MS);
    await expect(lid(page).getByText(TROUBLE.toolFail)).toBeVisible();
    // 그만둔 뒤에 늦게 와도 창이 불쑥 뜨지 않는다
    await Promise.all(held.splice(0).map((r) => r.continue()));
    await page.waitForTimeout(400);
    await expect(sheet(page)).toHaveCount(0);
  });

  test("화면 조각을 못 받으면 말하고, 다시 누르면 열린다", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    let fail = true;
    await page.route("**/_next/static/**", (route) => (fail ? route.abort() : route.continue()));
    await page.getByRole("button", { name: "받은 답 넣어 보기" }).click();
    await expect(lid(page).getByText(TROUBLE.toolFail)).toBeVisible();
    fail = false;
    await page.getByRole("button", { name: "받은 답 넣어 보기" }).click();
    await expect(sheet(page)).toBeVisible();
  });
});
