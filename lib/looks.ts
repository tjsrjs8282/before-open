// 스티커의 색과 모양. 붙는 차례대로 돌려 쓴다 — 저마다 다른 데서 떼어 온 것처럼.

import type { Shape } from "./peel.ts";

export interface Look {
  tone: "yellow" | "white" | "orange" | "black" | "red";
  shape: Shape;
  tilt: number;
}

export const LOOKS: readonly Look[] = [
  { tone: "yellow", shape: "round", tilt: -2.2 },
  { tone: "white", shape: "cut", tilt: 1.7 },
  { tone: "orange", shape: "pinked", tilt: -1.1 },
  { tone: "black", shape: "ticket", tilt: 2.4 },
  { tone: "red", shape: "pill", tilt: -2.8 },
];
