"use client";

// 휴대폰이 움직인 값을 받는다. 값은 이 화면 안에서만 쓰고 아무 데도 남기거나 보내지 않는다.

import { dropGravity, type Push } from "@/lib/stroke";

type Asks = { requestPermission?: () => Promise<"granted" | "denied"> };

/** 읽어도 된다 · 쓰는 사람이 막았다 · 이 기기에는 없다 */
export type May = "yes" | "no" | "none";

let answer: Promise<May> | null = null;

/** 아이폰은 움직임을 읽어도 되는지 묻는다. 손으로 누른 바로 그때 불러야 물어볼 수 있다 */
export const askMotion = (): Promise<May> => {
  if (typeof DeviceMotionEvent === "undefined") return Promise.resolve("none");
  const { requestPermission } = DeviceMotionEvent as unknown as Asks;
  if (!requestPermission) return Promise.resolve("yes");
  answer ??= requestPermission.call(DeviceMotionEvent).then(
    (said): May => (said === "granted" ? "yes" : "no"),
    (): May => "no",
  );
  // 막았으면 다음에 누를 때 다시 물어본다
  void answer.then((may) => {
    if (may !== "yes") answer = null;
  });
  return answer;
};

const full = (a: DeviceMotionEventAcceleration | null): Push | null =>
  a && a.x !== null && a.y !== null && a.z !== null ? { x: a.x, y: a.y, z: a.z } : null;

/** 움직일 때마다 가속도(중력을 뺀 것)와 앞 값에서 지난 시간(초)을 알린다 */
export const listenMotion = (tell: (push: Push, seconds: number) => void): (() => void) => {
  let last = 0;
  let gravity: Push | null = null;
  const hear = (e: DeviceMotionEvent) => {
    const now = performance.now();
    const seconds = last ? (now - last) / 1000 : 0;
    last = now;
    const free = full(e.acceleration);
    if (free) return tell(free, seconds);
    const raw = full(e.accelerationIncludingGravity);
    if (!raw) return;
    const split = dropGravity(gravity, raw, seconds);
    gravity = split.gravity;
    tell(split.push, seconds);
  };
  window.addEventListener("devicemotion", hear);
  return () => window.removeEventListener("devicemotion", hear);
};
