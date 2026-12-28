import { describe, expect, it } from "vitest";
import type { Box, Daman } from "@/lib/daman/box";
import { freshOf, headlines } from "@/lib/daman/fresh";
import type { TopicId } from "@/lib/daman/topics";

const daman = (id: string, topic: TopicId, first: string, quote = "소음이 커서 밤에는 쓰기 어렵습니다."): Daman => ({ id, topic, lead: { ai: "gemini", week: first, q: "q", quote }, others: [], said: { gemini: [first] }, first });
const box = (slug: string, goods: string, weeks: string[], damans: Daman[]): Box => ({ slug, name: slug, goods, questions: [], picked: { chatgpt: weeks }, damans, checks: [] });
const WEEK = "2026-12-27";

describe("이번 주에 새로 붙은 말", () => {
  it("전부터 권하던 제품에 이번 주에 처음 나온 말만 센다", () => {
    const old = box("전부터", "a", [WEEK, "2026-12-20"], [daman("noise", "noise", WEEK), daman("care", "care", "2026-12-20")]);
    const first = box("처음", "b", [WEEK], [daman("noise", "noise", WEEK)]);
    expect(freshOf([old, first], WEEK).map((f) => [f.box.slug, f.daman.id])).toEqual([["전부터", "noise"]]);
  });

  it("첫 화면에는 물건마다 하나씩, 많이 권해진 것부터. 값 이야기는 뒤로 미룬다", () => {
    const all = freshOf(
      [
        box("드묾", "a", [WEEK, "2026-12-20"], [daman("noise", "noise", WEEK)]),
        box("잦음", "a", [WEEK, "2026-12-20", "2026-12-13"], [daman("noise", "noise", WEEK)]),
        box("값", "b", [WEEK, "2026-12-20", "2026-12-13", "2026-12-06"], [daman("price", "price", WEEK, "같은 급의 다른 제품보다 비쌉니다.")]),
        box("다른 물건", "c", [WEEK, "2026-12-20"], [daman("care", "care", WEEK)]),
      ],
      WEEK,
    );
    expect(headlines(all, 6).map((f) => f.box.slug)).toEqual(["잦음", "다른 물건", "값"]);
    expect(headlines(all, 1)).toHaveLength(1);
  });
});
