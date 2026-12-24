import { describe, expect, it } from "vitest";
import { area, cssPolygon, foldAt, outline, type Pt, type Shape, wayOff } from "@/lib/peel";

const square: Pt[] = [[0, 0], [100, 0], [100, 100], [0, 100]];
const corner: Pt = [100, 100];
const apply = ([a, b, c, d, e, f]: readonly number[], [x, y]: Pt): Pt => [a! * x + c! * y + e!, b! * x + d! * y + f!];

describe("떼는 셈", () => {
  it("잡은 모서리는 늘 손가락 밑에 있다", () => {
    for (const to of [[60, 70], [10, 95], [-40, 20], [99, 90]] as Pt[]) {
      const fold = foldAt(square, corner, to)!;
      const [x, y] = apply(fold.matrix, corner);
      expect(x).toBeCloseTo(to[0], 6);
      expect(y).toBeCloseTo(to[1], 6);
    }
  });

  it("붙은 넓이와 들린 넓이를 더하면 늘 한 장이다", () => {
    for (const to of [[80, 80], [30, 60], [0, 0], [100, 20]] as Pt[]) {
      const fold = foldAt(square, corner, to)!;
      expect(area(fold.front) + area(fold.lifted)).toBeCloseTo(10_000, 4);
      expect(fold.off).toBeCloseTo(area(fold.lifted) / 10_000, 6);
    }
  });

  it("대각선 끝까지 끌면 꼭 절반이 들린다", () => {
    expect(foldAt(square, corner, [0, 0])!.off).toBeCloseTo(0.5, 6);
  });

  it("다 떨어지는 거리만큼 끌면 붙은 데가 없다", () => {
    for (const n of [[-1, 0], [0, -1], [-Math.SQRT1_2, -Math.SQRT1_2], [-0.6, -0.8]] as Pt[]) {
      const way = wayOff(square, corner, n);
      const fold = foldAt(square, corner, [corner[0] + n[0] * way, corner[1] + n[1] * way])!;
      expect(fold.off).toBeCloseTo(1, 6);
      expect(area(fold.front)).toBeCloseTo(0, 6);
    }
  });

  it("움직이지 않았으면 접지 않는다", () => {
    expect(foldAt(square, corner, corner)).toBeNull();
  });

  it("오린 모양은 모두 제 칸 안에 있고 칸을 거의 채운다", () => {
    for (const shape of ["round", "cut", "pinked", "ticket", "pill"] as Shape[]) {
      const poly = outline(shape, 340, 240);
      for (const [x, y] of poly) {
        expect(x).toBeGreaterThanOrEqual(-0.001);
        expect(x).toBeLessThanOrEqual(340.001);
        expect(y).toBeGreaterThanOrEqual(-0.001);
        expect(y).toBeLessThanOrEqual(240.001);
      }
      expect([shape, area(poly) / (340 * 240) > 0.94]).toEqual([shape, true]);
    }
  });

  it("빈 모양은 아무것도 보이지 않는 글로 적는다", () => {
    expect(cssPolygon([])).toBe("polygon(0 0, 0 0, 0 0)");
    expect(cssPolygon([[0, 0], [1, 0], [1, 1]])).toBe("polygon(0.00px 0.00px, 1.00px 0.00px, 1.00px 1.00px)");
  });
});
