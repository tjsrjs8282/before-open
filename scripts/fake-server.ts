// 받기 스크립트를 시험하는 가짜 GenRank.com — 견본 자료를 같은 꼴 · 같은 한도 머리로 돌려준다.
//   node scripts/fake-server.ts 4060 [하루 몫]

import { createServer } from "node:http";
import { SAMPLE_WEEKS, sampleResults } from "../fixtures/sample.ts";

const port = Number(process.argv[2] ?? 4060);
let left = Number(process.argv[3] ?? 1000);
let calls = 0;

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  const send = (status: number, body: unknown, headers: Record<string, string> = {}) => {
    res.writeHead(status, { "content-type": "application/json", "X-RateLimit-Limit": "6000", "X-RateLimit-Remaining": "100", "X-Quota-Remaining": String(left), ...headers });
    res.end(JSON.stringify(body));
  };
  calls++;
  if (req.headers.authorization !== "Bearer grk_fake") return send(401, { error: "bad key", code: "UNAUTHORIZED" });
  const spend = (n: number) => {
    if (n > left) return false;
    left -= n;
    return true;
  };
  const over = () => send(429, { error: "used up", code: "QUOTA_EXCEEDED", retry_at: "2026-12-25T15:00:00.000Z" }, { "Retry-After": "3600" });
  // 넷째 부름은 한 번 503 — 다시 부르는지 본다
  if (calls === 4) return send(503, { error: "busy", code: "UNAVAILABLE" }, { "Retry-After": "0" });

  if (url.pathname === "/runs") {
    if (!spend(1)) return over();
    const run = (week_start: string, status: string) => ({ id: week_start, week_start, scope: "national", language: "ko", status });
    return send(200, { runs: [run("2026-12-27", "running"), ...SAMPLE_WEEKS.map((w) => run(w, "completed"))] });
  }
  if (url.pathname === "/questions/results") {
    const slugs = (url.searchParams.get("slugs") ?? "").split(",");
    if (!spend(slugs.length)) return over();
    const all = sampleResults(0);
    return send(200, { results: all.filter((r) => slugs.includes(r.question.slug)), missing: slugs.filter((s) => !all.some((r) => r.question.slug === s)) });
  }
  const one = /^\/questions\/([^/]+)\/results$/.exec(url.pathname);
  if (one) {
    if (!spend(1)) return over();
    const i = SAMPLE_WEEKS.indexOf(url.searchParams.get("week") ?? "");
    const hit = i >= 0 ? sampleResults(i).find((r) => r.question.slug === one[1]) : undefined;
    return hit ? send(200, hit) : send(404, { error: "none", code: i < 0 ? "WEEK_NOT_MEASURED" : "NOT_FOUND" });
  }
  send(404, { error: "none", code: "NOT_FOUND" });
}).listen(port, () => console.log(`가짜 서버 ${port}`));
