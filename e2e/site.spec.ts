import { expect, test } from "@playwright/test";
import { encode } from "uqr";
import { at, LEAD, LONG, on, ready, settle } from "./help";

test("화면마다 제목 · 설명 · 정식 주소 · 공유 그림이 따로 있다", async ({ page, request }) => {
  const seen = { title: new Set<string>(), description: new Set<string>(), image: new Set<string>() };
  const paths = ["/", at(LEAD), at("sample-모형기술-닦이-m3"), "/k/robot-vacuum", "/k/earphones", "/q/home-vacuums-best-robot-vacuum", "/how"];
  for (const path of paths) {
    await page.goto(path);
    seen.title.add(await page.title());
    seen.description.add((await page.locator('meta[name="description"]').getAttribute("content"))!);
    expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toMatch(new RegExp(`${path === "/" ? "" : path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
    await expect(page.locator("h1")).toHaveCount(1);
    seen.image.add((await page.locator('meta[property="og:image"]').getAttribute("content"))!);
  }
  expect(seen.title.size).toBe(paths.length);
  expect(seen.description.size).toBe(paths.length);
  // 상자마다, 물건마다 그림이 다르다. '센 방법'은 첫 화면 것을 쓴다
  expect(new Set([...seen.image].map((url) => new URL(url).pathname)).size).toBe(paths.length - 1);
  for (const url of seen.image) {
    const res = await request.get(new URL(url).pathname + new URL(url).search);
    expect(res.status(), url).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/jpeg");
  }
});

test("처음 받은 HTML 에 답과 출처가 들어 있다", async ({ request }) => {
  const html = await (await request.get(at(LEAD))).text();
  expect(html).toContain("걸레를 말리는 동안 소음이 두 시간 넘게 이어집니다.");
  expect(html).toContain("https://www.genrank.com/ko-kr/q/home-vacuums-best-robot-vacuum");
  expect(html).toContain("https://www.genrank.com/ko-kr/e/");
});

test("말이 없는 상자는 검색에 싣지 않고, 공유할 때는 물건 그림을 쓴다", async ({ page, request }) => {
  for (const path of [at("sample-가나다-구석봇-c5"), "/b/any--robot-vacuum"]) {
    await page.goto(path);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/k\/robot-vacuum$/);
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/k\/robot-vacuum\/opengraph-image$/);
  }
  const map = await (await request.get("/sitemap.xml")).text();
  expect(map).not.toContain("any--");
  expect(map).not.toContain(encodeURIComponent("구석봇"));
});

test("견본 자료로 도는 화면은 검색에 싣지 않고, 견본이라고 밝힌다", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("note")).toContainText("견본 자료입니다.");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /");
  const map = await (await request.get("/sitemap.xml")).text();
  expect(map).toContain("/k/robot-vacuum");
  expect(map).toContain("/q/home-vacuums-best-robot-vacuum");
});

test("브라우저는 이 서버하고만 통신하고, 오류가 없다", async ({ page, baseURL }) => {
  await on(page, "2026-12-24");
  const away: string[] = [];
  const errors: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith(baseURL!) && !/^(data|blob):/.test(r.url())) away.push(r.url());
  });
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  for (const path of ["/", at(LEAD), "/k", "/k/robot-vacuum", "/q/home-vacuums-best-robot-vacuum", "/how", "/my"]) {
    const res = await page.goto(path, { waitUntil: "networkidle" });
    expect(res!.headers()["content-security-policy"]).toContain("connect-src 'self'");
  }
  await page.goto("/");
  await page.getByRole("button", { name: /품명/ }).click();
  await expect(page.getByRole("button", { name: /견본전자 클린봇/ }).last()).toBeVisible();
  expect(away).toEqual([]);
  expect(errors).toEqual([]);
});

test("컴퓨터에서는 이 상자의 주소를 QR 로 휴대폰에 옮긴다", async ({ page, baseURL }) => {
  const path = `${at(LONG)}?ai=claude&d=2026-12-20`;
  await page.goto(path);
  await page.getByRole("button", { name: "휴대폰으로 긋기" }).click();
  const qr = page.getByRole("dialog", { name: "휴대폰이 칼이 됩니다" }).getByRole("img", { name: /QR/ });
  await expect(qr).toBeVisible();
  // 같은 주소로 만든 그림과 칸 하나까지 같은가
  const { size, data } = encode(`${baseURL}${path}`, { ecc: "L", border: 0 });
  await expect(qr).toHaveAttribute("viewBox", `-3 -3 ${size + 6} ${size + 6}`);
  await expect(qr.locator("path")).toHaveAttribute("d", data.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join(""));
});

test("글자가 모두 우리가 실은 글꼴로 그려진다", async ({ page }) => {
  for (const path of ["/", `${at(LEAD)}#in`, "/how", "/k/robot-vacuum", "/q/home-vacuums-best-robot-vacuum", "/my"]) {
    // 오늘을 알고 나면 날짜 칸이 바뀐다. 그 뒤에 읽어야 읽는 사이에 사라지는 칸이 없다
    await page.goto(path, { waitUntil: "networkidle" });
    if (path === "/") await ready(page);
    await settle(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");
    const { root } = await cdp.send("DOM.getDocument", { depth: 1 });
    const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: "body *:not(script):not(style):not(svg):not(svg *)" });
    const outside = new Set<string>();
    for (const nodeId of nodeIds) {
      const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
      for (const f of fonts) if (!f.isCustomFont) outside.add(f.familyName);
    }
    expect([...outside], path).toEqual([]);
  }
});
