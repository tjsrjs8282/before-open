// 사진 위에 놓인 종이 한 장의 자리와, 손가락으로 옮기고 돌리고 키우는 셈.
// 자리는 모두 사진 너비를 1 로 둔 값이다 — 작은 화면에서 놓은 자리가 큰 사진에서도 그대로다.

import type { Pt } from "./peel.ts";

export interface Spot {
  /** 종이 한가운데 */
  x: number;
  y: number;
  /** 종이 너비 */
  size: number;
  /** 기울기(라디안) */
  turn: number;
}

const MIN = 0.14;
const MAX = 1.05;

const spin = ([x, y]: Pt, a: number): Pt => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

/** tall — 사진의 세로 ÷ 가로. 가운데가 사진 밖으로 나가지 않고, 읽을 수 없게 작아지지 않는다 */
export const keep = (s: Spot, tall: number): Spot => ({
  x: Math.min(1, Math.max(0, s.x)),
  y: Math.min(tall, Math.max(0, s.y)),
  size: Math.min(MAX, Math.max(MIN, s.size)),
  turn: Math.atan2(Math.sin(s.turn), Math.cos(s.turn)),
});

/** ratio — 종이의 세로 ÷ 가로 */
export const holds = (s: Spot, ratio: number, at: Pt): boolean => {
  const [u, v] = spin([at[0] - s.x, at[1] - s.y], -s.turn);
  return Math.abs(u) <= s.size / 2 && Math.abs(v) <= (s.size * ratio) / 2;
};

/** 돌리고 키우는 손잡이가 놓이는 오른쪽 아래 모서리 */
export const cornerOf = (s: Spot, ratio: number): Pt => {
  const [u, v] = spin([s.size / 2, (s.size * ratio) / 2], s.turn);
  return [s.x + u, s.y + v];
};

/** 모서리를 to 까지 끌었다 — 가운데는 그대로 두고 돌리면서 키운다 */
export const dragCorner = (s: Spot, ratio: number, to: Pt): Spot => {
  const [dx, dy] = [to[0] - s.x, to[1] - s.y];
  return { ...s, size: (2 * Math.hypot(dx, dy)) / Math.hypot(1, ratio), turn: Math.atan2(dy, dx) - Math.atan2(ratio, 1) };
};

/** 두 손가락이 from 에서 to 로 갔다 — 손가락 밑의 종이가 손가락을 따라간다 */
export const pinch = (s: Spot, from: readonly [Pt, Pt], to: readonly [Pt, Pt]): Spot => {
  const gap = (p: readonly [Pt, Pt]): Pt => [p[1][0] - p[0][0], p[1][1] - p[0][1]];
  const mid = (p: readonly [Pt, Pt]): Pt => [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2];
  const [a, b] = [gap(from), gap(to)];
  const by = Math.hypot(...b) / Math.max(1e-6, Math.hypot(...a));
  const turned = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]);
  const [m, n] = [mid(from), mid(to)];
  const [u, v] = spin([(s.x - m[0]) * by, (s.y - m[1]) * by], turned);
  return { x: n[0] + u, y: n[1] + v, size: s.size * by, turn: s.turn + turned };
};
