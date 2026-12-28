// 휴대폰을 칼처럼 그은 길이를 움직임 센서로 셈한다. 화면 요소를 모르는 순수한 셈만 둔다.
// 가속도를 한 번 더하면 속력, 두 번 더하면 길이다. 센서의 오차가 쌓이지 않게 떨림은 걸러 내고, 속력은 서서히 잊는다.

export interface Push {
  x: number;
  y: number;
  z: number;
}

export interface Stroke {
  /** 떨림을 걸러 낸 가속도 m/s² */
  push: Push;
  /** 지금 속도 m/s */
  speed: Push;
  /** 이제까지 그은 길이 m */
  length: number;
}

/**
 * 셈한 길이가 이만큼(m) 되면 테이프 한 줄이 다 갈린다.
 * 센서는 실제보다 짧게 알려 준다. 손으로는 15 ~ 25cm, 작은 상자의 폭만큼 그으면 된다.
 */
export const TAPE = 0.11;

/** 손 떨림과 진동을 걸러 내는 시간(초) */
const SMOOTH = 0.03;
/** 이보다 작은 가속도는 멈춘 것으로 본다 — 중력이 덜 빠진 값이 이만큼 남는다 */
const REST = 0.25;
/** 속력을 잊는 시간(초). 멈춰 있을 때는 더 빨리 잊는다 */
const FADE = 1.2;
const FADE_AT_REST = 0.12;
/** 이보다 느리면 긋는 것으로 치지 않는다(m/s) */
const SLOWEST = 0.09;
/** 화면이 잠깐 멈췄다 돌아와도 한꺼번에 길게 셈하지 않는다(초) */
const LONGEST = 0.05;

const zero: Push = { x: 0, y: 0, z: 0 };
export const NO_STROKE: Stroke = { push: zero, speed: zero, length: 0 };

export const size = (p: Push): number => Math.hypot(p.x, p.y, p.z);
const mix = (a: Push, b: Push, f: (a: number, b: number) => number): Push => ({ x: f(a.x, b.x), y: f(a.y, b.y), z: f(a.z, b.z) });

/** a — 중력을 뺀 가속도, seconds — 앞 값에서 지난 시간 */
export const addPush = (now: Stroke, a: Push, seconds: number): Stroke => {
  const dt = Math.min(Math.max(seconds, 0), LONGEST);
  const push = mix(now.push, a, (from, to) => from + (to - from) * (dt / (dt + SMOOTH)));
  const moving = size(push) >= REST;
  const keep = Math.exp(-dt / (moving ? FADE : FADE_AT_REST));
  const speed = mix(now.speed, push, (v, p) => v * keep + (moving ? p * dt : 0));
  const fast = size(speed);
  return { push, speed, length: now.length + (fast > SLOWEST ? fast * dt : 0) };
};

/** 중력을 빼 주지 않는 기기 — 천천히 변하는 몫을 중력으로 보고 뺀다 */
export const dropGravity = (gravity: Push | null, raw: Push, seconds: number): { gravity: Push; push: Push } => {
  const dt = Math.min(Math.max(seconds, 0), LONGEST);
  const next = gravity ? mix(gravity, raw, (g, r) => g + (r - g) * (dt / (dt + 0.5))) : raw;
  return { gravity: next, push: mix(raw, next, (r, g) => r - g) };
};
