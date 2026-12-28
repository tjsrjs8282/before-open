import { describe, expect, it } from "vitest";
import type { Pt } from "@/lib/peel";
import { cornerOf, dragCorner, holds, keep, pinch, type Spot } from "@/lib/place";

const RATIO = 0.62;
const at: Spot = { x: 0.5, y: 0.6, size: 0.4, turn: 0.3 };
const near = (a: Spot, b: Spot) => (Object.keys(b) as (keyof Spot)[]).forEach((k) => expect(a[k], k).toBeCloseTo(b[k], 9));

describe("사진 위의 자리", () => {
  it("모서리를 제자리로 끌면 그대로다", () => {
    near(dragCorner(at, RATIO, cornerOf(at, RATIO)), at);
  });

  it("모서리를 끌면 가운데는 그대로이고, 모서리가 손가락 밑으로 온다", () => {
    const to: Pt = [0.9, 0.95];
    const next = dragCorner(at, RATIO, to);
    expect([next.x, next.y]).toEqual([at.x, at.y]);
    const corner = cornerOf(next, RATIO);
    expect(corner[0]).toBeCloseTo(to[0], 9);
    expect(corner[1]).toBeCloseTo(to[1], 9);
  });

  it("두 손가락으로 돌리고 키우면 손가락 밑의 자리가 손가락을 따라간다", () => {
    const from: [Pt, Pt] = [[0.4, 0.55], [0.6, 0.65]];
    const to: [Pt, Pt] = [[0.35, 0.8], [0.7, 0.6]];
    const next = pinch(at, from, to);
    // 종이에서의 자리(너비를 1 로)가 두 손가락 모두 앞뒤로 같은가
    const on = (s: Spot, p: Pt) => {
      const [dx, dy] = [p[0] - s.x, p[1] - s.y];
      return [(dx * Math.cos(s.turn) + dy * Math.sin(s.turn)) / s.size, (dy * Math.cos(s.turn) - dx * Math.sin(s.turn)) / s.size];
    };
    for (const i of [0, 1] as const) on(next, to[i]).forEach((v, k) => expect(v).toBeCloseTo(on(at, from[i])[k]!, 9));
  });

  it("기울어진 종이도 눌린 자리를 안다", () => {
    const flat: Spot = { ...at, turn: 0 };
    expect(holds(flat, RATIO, [0.69, 0.6])).toBe(true);
    expect(holds(flat, RATIO, [0.5, 0.75])).toBe(false);
    expect(holds({ ...flat, turn: Math.PI / 2 }, RATIO, [0.69, 0.6])).toBe(false);
    expect(holds({ ...flat, turn: Math.PI / 2 }, RATIO, [0.5, 0.75])).toBe(true);
  });

  it("사진 밖으로 나가거나 읽을 수 없게 작아지지 않는다", () => {
    const out = keep({ x: -3, y: 9, size: 0.001, turn: Math.PI * 5 }, 1.25);
    expect([out.x, out.y]).toEqual([0, 1.25]);
    expect(out.size).toBeGreaterThan(0.1);
    expect(Math.abs(out.turn)).toBeLessThanOrEqual(Math.PI);
    expect(keep({ ...at, size: 9 }, 1.25).size).toBeLessThan(1.2);
  });
});
