import { defineConfig, devices } from "@playwright/test";

const PORT = 3061;

/** 화면 시험은 늘 견본 자료로, 운영과 같은 빌드에서 돈다 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
    // 이 PC 에서는 설치된 크롬으로, 깃허브에서는 내려받은 크로미움으로
    ...(process.env.CI ? {} : { channel: "chrome" }),
  },
  projects: [
    { name: "phone", testMatch: /(flow|knife|pickers|pages|trouble|touch|mine|photo|again)\.spec\.ts/, use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, ...(process.env.CI ? {} : { channel: "chrome" }) } },
    { name: "desktop", testMatch: /(flow|layout|site|photo)\.spec\.ts/, use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    env: { BOX_DATA: "sample" },
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
