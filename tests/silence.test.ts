import { describe, expect, it } from "vitest";
import type { Facts } from "@/lib/daman/merge";
import { atLeast, ofTen, quietOnSearch, silenceOf } from "@/lib/silence";

const facts = (byAi: Facts["byAi"]): Pick<Facts, "byAi"> => ({ byAi });

describe("곳마다 말이 없던 몫", () => {
  const all = silenceOf(facts({ chatgpt: { picks: 100, silent: 48 }, "naver-briefing": { picks: 50, silent: 42 }, "google-overview": { picks: 50, silent: 36 }, claude: { picks: 0, silent: 0 } }));

  it("말이 없던 곳부터 놓고, 권한 적이 없는 곳은 뺀다", () => {
    expect(all.map((x) => [x.ai, ofTen(x.rate)])).toEqual([["naver-briefing", 8], ["google-overview", 7], ["chatgpt", 5]]);
  });

  it("검색하면 뜨는 두 곳이 가장 말이 없을 때만 그렇게 말한다", () => {
    expect(quietOnSearch(all).map((x) => x.ai)).toEqual(["naver-briefing", "google-overview"]);
    expect(quietOnSearch(silenceOf(facts({ chatgpt: { picks: 10, silent: 9 }, "naver-briefing": { picks: 10, silent: 8 }, "google-overview": { picks: 10, silent: 7 } })))).toEqual([]);
    // 견줄 곳이 없으면 말하지 않는다
    expect(quietOnSearch(silenceOf(facts({ "naver-briefing": { picks: 10, silent: 8 }, "google-overview": { picks: 10, silent: 7 } })))).toEqual([]);
  });

  it("적어도라고 말하는 수는 앞 두 자리만 남기고 내려 적는다", () => {
    expect([11474, 8999, 129, 99, 7, 0].map(atLeast)).toEqual([11000, 8900, 120, 99, 7, 0]);
  });
});
