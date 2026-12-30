import { expect, test } from "@playwright/test";
import { at, cut, inside, LEAD, lid, live, on, ready, settle, stickers } from "./help";

test.beforeEach(async ({ page }) => on(page, "2026-12-24"));

test("첫 화면에 하는 일과 첫 스티커가 바로 보인다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/AI한테 묻고 산 물건이 왔나요\?.*그 AI가 말 안 한 단점부터 떼세요\./);
  await expect(live(page)).toContainText("네이버 AI탭이 2번 권하면서 안 한 말");
  await expect(live(page)).toContainText("먼지봉투와 전용 세제 같은 소모품 비용이 해마다 듭니다.");
  await expect(live(page).getByRole("link", { name: "원문" })).toHaveAttribute("href", "https://www.genrank.com/ko-kr/q/home-vacuums-best-robot-vacuum#model-answers");
  await expect(lid(page)).toContainText("반품은 12월 31일(목)까지");
  await expect(stickers(page)).toHaveCount(6);
});

test("모서리를 누르면 떨어지고, 다시 붙일 수 있다", async ({ page }) => {
  await page.goto("/");
  await live(page).getByRole("button", { name: "청소 · 관리 스티커 떼기" }).click();
  await expect(stickers(page)).toHaveCount(5);
  await expect(page.getByText("5장 남았습니다")).toBeVisible();
  await page.getByRole("button", { name: "다시 붙이기" }).click();
  await expect(stickers(page)).toHaveCount(6);
});

test("끌어서 뗀다. 조금만 들고 놓으면 도로 붙는다", async ({ page }) => {
  await page.goto("/");
  await settle(page);
  const box = (await live(page).boundingBox())!;
  const drag = async (share: number) => {
    await page.mouse.move(box.x + box.width * 0.94, box.y + box.height * 0.93);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * (0.94 - share), box.y + box.height * (0.93 - share), { steps: 12 });
    await page.waitForTimeout(80);
    await page.mouse.up();
  };
  await drag(0.12);
  await page.waitForTimeout(500);
  await expect(stickers(page)).toHaveCount(6);
  await drag(0.7);
  await expect(stickers(page)).toHaveCount(5);
});

test("키보드로도 떼고 뜯는다", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await live(page).getByRole("button").focus();
  await page.keyboard.press("Enter");
  await expect(stickers(page)).toHaveCount(5);
  await page.getByRole("button", { name: "상자 뜯기" }).focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await expect(inside(page)).toBeVisible();
  await expect(inside(page)).toBeFocused();
});

test("칼을 끝까지 밀면 열린다. 가르다 만 테이프는 그대로 있다", async ({ page }) => {
  await page.goto("/");
  const knife = page.getByRole("button", { name: "상자 뜯기" });
  await knife.scrollIntoViewIfNeeded();
  const k = (await knife.boundingBox())!;
  const track = (await page.locator("[data-tape]").boundingBox())!;
  await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width * 0.5, k.y + k.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(inside(page)).toBeHidden();
  expect((await knife.boundingBox())!.x).toBeGreaterThan(k.x + 40);
  const half = (await knife.boundingBox())!;
  await page.mouse.move(half.x + half.width / 2, half.y + half.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width - 4, k.y + k.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(inside(page)).toBeVisible();
});

test("뚜껑이 열리는 첫 순간의 겉면은 열기 전과 똑같다", async ({ page }) => {
  await page.goto("/");
  await settle(page);
  const before = await page.evaluate(() => {
    const spots = (root: ParentNode) =>
      [...root.querySelectorAll("h1, nav, [data-sticker]")].map((el) => {
        const r = (el.matches("[data-sticker]") ? el.parentElement! : el).getBoundingClientRect();
        return [r.left, r.top, r.width].map(Math.round);
      });
    // 베껴 둔 겉면이 붙는 바로 그때의 모습을 적어 둔다
    const seen: { spots: number[][]; faint: number }[] = [];
    Object.assign(window, { seen });
    new MutationObserver(() => {
      const copy = document.querySelector("[data-still] [data-lid]");
      if (!copy || seen.length > 0) return;
      const faint = [...copy.querySelectorAll("[data-sticker]")].filter((el) => getComputedStyle(el.parentElement!).opacity !== "1").length;
      seen.push({ spots: spots(copy), faint });
    }).observe(document.body, { childList: true, subtree: true });
    return spots(document.querySelector("[data-lid]")!);
  });
  await cut(page);
  const [first] = await page.evaluate(() => (window as unknown as { seen: { spots: number[][]; faint: number }[] }).seen);
  expect(before.length).toBeGreaterThan(3);
  expect(first!.faint).toBe(0);
  expect(first!.spots.length).toBe(before.length);
  first!.spots.forEach((at, i) => at.forEach((v, k) => expect(Math.abs(v - before[i]![k]!), `${i}번째 자리`).toBeLessThanOrEqual(2)));
});

test("속에는 법과 마감이 있고, 뒤로 가기는 상자를 닫는다", async ({ page }) => {
  await page.goto("/");
  await cut(page);
  await expect(inside(page)).toContainText("다만, 재화등의 내용을 확인하기 위하여 포장 등을 훼손한 경우는 제외한다.");
  await expect(inside(page)).toContainText("뜯어도 됩니다");
  await expect(inside(page)).toContainText("12월 31일 목요일");
  await expect(inside(page)).toContainText("7일 남음");
  // 달력에는 받은 날과, AI 들에게 다시 묻는 날과, 마지막 날이 표시돼 있다
  const calendar = inside(page).getByRole("table", { name: "받은 날부터 마지막 날까지의 달력" });
  await expect(calendar.getByRole("cell", { name: "24 받은 날" })).toBeVisible();
  await expect(calendar.getByRole("cell", { name: "27 AI들에게 다시 묻는 날" })).toBeVisible();
  await expect(calendar.getByRole("cell", { name: "31 마지막 날" })).toBeVisible();
  await expect(inside(page)).toContainText("붙어 있던 말 6가지");
  await page.goBack();
  await expect(lid(page)).toBeVisible();
  await expect(page).toHaveURL("/");
  await cut(page);
  await page.getByRole("button", { name: "겉면 다시 보기" }).click();
  await expect(lid(page)).toBeVisible();
});

test("마지막 날이 쉬는 날이면 밀리고, 지난 뒤에는 남은 길을 알려 준다", async ({ page }) => {
  await page.goto("/?d=2026-12-25");
  await expect(lid(page)).toContainText("반품은 1월 4일(월)까지");
  await cut(page);
  await expect(inside(page)).toContainText("7일째인 1월 1일이 새해 첫날이라 1월 4일(월)까지로 밀립니다.");
  // 밀린 만큼 달력도 한 줄 길어진다
  await expect(inside(page).getByRole("table").getByRole("row")).toHaveCount(4);
  await expect(inside(page).getByRole("cell", { name: "4 마지막 날" })).toBeVisible();
  await on(page, "2027-01-05");
  await page.reload();
  await expect(inside(page)).toContainText("지났습니다");
  await expect(inside(page)).toContainText("받은 날부터 석 달 안에는 돌려보낼 수 있습니다.");
});

test("돌려보내기는 고쳐 쓸 글을, 그냥 쓰기는 보낼 길을 준다", async ({ page }) => {
  await page.goto(at(LEAD));
  await cut(page);
  await page.getByRole("button", { name: "돌려보내기" }).click();
  await expect(page.getByRole("textbox")).toHaveValue(/^12월 24일에 받은 견본전자 클린봇 R10 Ultra 반품을 신청합니다\./);
  await page.getByRole("textbox").fill("고쳐 쓴 글");
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "글 복사하기" }).click();
  await expect(page.getByRole("status").filter({ hasText: "글을 복사했습니다" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("고쳐 쓴 글");
  // 다음에 할 일이 바로 밑에 있다 — 산 곳의 주문 목록
  for (const [shop, host] of [["쿠팡", "mc.coupang.com"], ["네이버", "orders.pay.naver.com"], ["11번가", "buy.11st.co.kr"], ["SSG.COM", "pay.ssg.com"]] as const) {
    const link = page.getByRole("link", { name: `${shop} 주문 목록` });
    expect(new URL((await link.getAttribute("href"))!).host).toBe(host);
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
  await page.getByRole("button", { name: "그냥 쓰기" }).click();
  await expect(page.getByRole("button", { name: "같은 걸 산 사람에게 보내기" })).toBeVisible();
  await page.getByRole("link", { name: "내 상자 보기" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "견본전자 클린봇 R10 Ultra" })).toContainText("쓰기로 함");
});

test("달력 파일에 새로 재는 날과 마감 전날이 들어간다", async ({ page }) => {
  await page.goto("/");
  await cut(page);
  const wait = page.waitForEvent("download");
  await page.getByRole("button", { name: "달력에 넣기" }).click();
  const file = await wait;
  expect(file.suggestedFilename()).toBe("before-open.ics");
  const stream = await file.createReadStream();
  let text = "";
  for await (const part of stream) text += part;
  expect(text).toContain("DTSTART;VALUE=DATE:20261228");
  expect(text).toContain("DTSTART;VALUE=DATE:20261230");
});

test("움직임을 줄여 둔 기기에서도 그대로 된다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await live(page).getByRole("button").click();
  await expect(stickers(page)).toHaveCount(5);
  await page.getByRole("button", { name: "상자 뜯기" }).click();
  await expect(inside(page)).toBeVisible();
});
