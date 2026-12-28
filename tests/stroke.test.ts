import { describe, expect, it } from "vitest";
import { addPush, dropGravity, NO_STROKE, type Push, TAPE } from "../lib/stroke.ts";

const HZ = 60;
/** 서 있다가 meters 를 seconds 동안 부드럽게 긋고 멈추는 손 */
const sweep = (meters: number, seconds: number) => (t: number): number => {
  const u = (t - 0.2) / seconds;
  return u < 0 || u > 1 ? 0 : (meters * (60 * u - 180 * u ** 2 + 120 * u ** 3)) / seconds ** 2;
};
const run = (seconds: number, at: (t: number) => Push, from = NO_STROKE) => {
  let s = from;
  for (let i = 0; i < seconds * HZ; i++) s = addPush(s, at(i / HZ), 1 / HZ);
  return s;
};
const along = (f: (t: number) => number, [x, y, z] = [1, 0, 0]) => (t: number): Push => ({ x: f(t) * x!, y: f(t) * y!, z: f(t) * z! });

describe("휴대폰을 그은 길이", () => {
  it.each([
    ["빠르게 20cm", 0.2, 0.35],
    ["보통 빠르기로 20cm", 0.2, 0.6],
    ["천천히 25cm", 0.25, 1],
  ])("%s 그으면 다 뜯긴다", (_, meters, seconds) => {
    expect(run(seconds + 0.6, along(sweep(meters, seconds))).length).toBeGreaterThan(TAPE);
  });

  it("어느 쪽으로 그어도 같은 길이로 셈한다", () => {
    const right = run(1.2, along(sweep(0.25, 0.6))).length;
    expect(run(1.2, along(sweep(0.25, 0.6), [-1, 0, 0])).length).toBeCloseTo(right, 5);
    expect(run(1.2, along(sweep(0.25, 0.6), [0.6, -0.64, 0.48])).length).toBeCloseTo(right, 5);
  });

  it("센서가 약하게 알려 줘도 30cm 를 그으면 뜯긴다", () => {
    expect(run(1.4, along((t) => sweep(0.3, 0.8)(t) * 0.7)).length).toBeGreaterThan(TAPE);
  });

  it("조금 긋다 멈추면 덜 뜯기고, 이어서 그으면 마저 뜯긴다", () => {
    const some = run(1, along(sweep(0.08, 0.4)));
    expect(some.length).toBeGreaterThan(0.02);
    expect(some.length).toBeLessThan(TAPE);
    expect(run(1.2, along(sweep(0.15, 0.5)), { ...NO_STROKE, length: some.length }).length).toBeGreaterThan(TAPE);
  });

  it("들고만 있거나 손이 떨리는 것은 긋는 것이 아니다", () => {
    expect(run(5, () => ({ x: 0.1, y: -0.08, z: 0.12 })).length).toBe(0);
    expect(run(5, (t) => ({ x: 0.3 * Math.sin(57 * t), y: 0.25 * Math.sin(44 * t), z: 0.1 })).length).toBeLessThan(0.01);
  });

  it("화면이 멈췄다 돌아와도 한꺼번에 길게 셈하지 않는다", () => {
    const fast = run(0.5, along(sweep(0.3, 0.6)));
    expect(addPush(fast, { x: 5, y: 0, z: 0 }, 3).length - fast.length).toBeLessThan(0.08);
  });
});

describe("중력을 빼 주지 않는 기기", () => {
  it("가만히 있으면 0 에 가깝고, 그으면 다 뜯긴다", () => {
    let gravity: Push | null = null;
    let s = NO_STROKE;
    const move = sweep(0.3, 0.5);
    for (let i = 0; i < 2.2 * HZ; i++) {
      const t = i / HZ;
      const split = dropGravity(gravity, { x: 1.2 + move(t - 1), y: 6.9, z: 6.8 }, 1 / HZ);
      gravity = split.gravity;
      s = addPush(s, split.push, 1 / HZ);
      if (t < 1) expect(s.length).toBe(0);
    }
    expect(s.length).toBeGreaterThan(TAPE);
  });
});
