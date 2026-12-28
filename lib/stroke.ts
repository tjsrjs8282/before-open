// 휴대폰을 칼처럼 그은 길이를 움직임 센서로 셈한다. 화면 요소를 모르는 순수한 셈만 둔다.
// 가속도를 한 번 더하면 속력, 두 번 더하면 길이다. 센서의 오차가 쌓이지 않게, 가만히 있을 때 남는 값은 누르기 전에 재어 빼고
// 떨림은 걸러 내고 속력은 서서히 잊는다.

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
  /** 가만히 있어도 센서에 남는 값 m/s². 중력이 덜 빠진 몫이다 */
  still: Push;
  /** 남는 값을 잰 시간(초) */
  seen: number;
}

/**
 * 셈한 길이가 이만큼(m) 되면 테이프 한 줄이 다 갈린다.
 * 센서는 실제보다 짧게 알려 준다. 손으로는 15 ~ 25cm, 작은 상자의 폭만큼 그으면 된다.
 */
export const TAPE = 0.1;

/** 손 떨림과 진동을 걸러 내는 시간(초) */
const SMOOTH = 0.04;
/** 남는 값을 빼고도 이보다 작은 가속도는 멈춘 것으로 본다 */
const REST = 0.14;
/** 속력을 잊는 시간(초). 밀지도 멈추지도 않는 한가운데가 있어, 멈춘 것 같아도 잠깐은 이어서 셈한다 */
const FADE = 2;
const FADE_AT_REST = 0.3;
/** 이보다 느리면 긋는 것으로 치지 않는다(m/s) */
const SLOWEST = 0.05;
/** 이보다 크면 들고 옮기는 중이라 남는 값을 재지 않는다 */
const CALM = 0.6;
/** 남는 값은 이만큼(초)의 평균이다. 옮기다 멈춘 바로 뒤에 눌러도 옮기던 움직임이 섞이지 않게 넉넉히 */
const SETTLE = 1;
/** 화면이 잠깐 멈췄다 돌아와도 한꺼번에 길게 셈하지 않는다(초) */
const LONGEST = 0.05;

const zero: Push = { x: 0, y: 0, z: 0 };
export const NO_STROKE: Stroke = { push: zero, speed: zero, length: 0, still: zero, seen: 0 };

export const size = (p: Push): number => Math.hypot(p.x, p.y, p.z);
const mix = (a: Push, b: Push, f: (a: number, b: number) => number): Push => ({ x: f(a.x, b.x), y: f(a.y, b.y), z: f(a.z, b.z) });

/** time 초쯤에 걸쳐 from 에서 to 로 다가간다 */
const lean = (from: Push, to: Push, dt: number, time: number): Push => {
  const part = dt > 0 ? dt / (dt + time) : 0;
  return mix(from, to, (f, t) => f + (t - f) * part);
};
const short = (seconds: number): number => Math.min(Math.max(seconds, 0), LONGEST);

/** 단추를 누르지 않은 동안 — 가만히 있을 때 남는 값을 재어 둔다 */
export const settle = (now: Stroke, a: Push, seconds: number): Stroke => {
  if (size(a) > CALM) return now;
  const dt = short(seconds);
  // 처음에는 이제까지 본 것의 평균이고, 그 뒤로는 옛 값을 서서히 잊는다
  return { ...now, still: lean(now.still, a, dt, Math.min(now.seen, SETTLE)), seen: now.seen + dt };
};

/** 단추를 다시 눌렀을 때 — 이제까지 그은 길이와 남는 값만 이어 간다 */
export const again = (now: Stroke): Stroke => ({ ...NO_STROKE, length: now.length, still: now.still, seen: now.seen });

/** 누르고 있는 동안. a — 중력을 뺀 가속도, seconds — 앞 값에서 지난 시간 */
export const addPush = (now: Stroke, a: Push, seconds: number): Stroke => {
  const dt = short(seconds);
  const push = lean(now.push, mix(a, now.still, (v, left) => v - left), dt, SMOOTH);
  const moving = size(push) >= REST;
  const keep = Math.exp(-dt / (moving ? FADE : FADE_AT_REST));
  const speed = mix(now.speed, push, (v, p) => v * keep + (moving ? p * dt : 0));
  const fast = size(speed);
  return {
    push,
    speed,
    length: now.length + (fast > SLOWEST ? fast * dt : 0),
    still: moving ? now.still : lean(now.still, a, dt, SETTLE),
    seen: now.seen,
  };
};

/** 중력을 빼 주지 않는 기기 — 천천히 변하는 몫을 중력으로 보고 뺀다 */
export const dropGravity = (gravity: Push | null, raw: Push, seconds: number): { gravity: Push; push: Push } => {
  const next = gravity ? lean(gravity, raw, short(seconds), 0.5) : raw;
  return { gravity: next, push: mix(raw, next, (r, g) => r - g) };
};
