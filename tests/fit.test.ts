import { describe, expect, it } from "vitest";
import { fitSize, linesAt } from "@/lib/fit";

const box = { width: 560, height: 158, line: 1.3, max: 50, min: 24 };

describe("공유 그림의 글자 크기", () => {
  it("짧으면 크게, 길면 작게 — 고른 크기로는 칸을 넘지 않는다", () => {
    const short = "“소음이 큽니다.”";
    const middle = "“귀가 작은 사람은 오래 끼면 통증이 있을 수 있습니다.”";
    const long = "“카펫 먼지 흡입은 약하다는 실사용 시험이 있어 카펫이 많은 집이라면 다른 모델을 먼저 살펴보는 편이 낫습니다.”";
    const sizes = [short, middle, long].map((t) => fitSize(t, box));
    expect(sizes[0]).toBe(50);
    expect(sizes[1]!).toBeLessThan(50);
    expect(sizes[2]!).toBeLessThan(sizes[1]!);
    for (const [i, t] of [short, middle, long].entries()) expect(linesAt(t, sizes[i]!, box.width) * sizes[i]! * box.line).toBeLessThanOrEqual(box.height);
  });
  it("아무리 길어도 읽을 수 있는 크기 아래로는 줄이지 않는다", () => {
    expect(fitSize("가나다라마바사 ".repeat(40), box)).toBe(24);
  });
});
