// 스티커 한 장을 떼는 손놀림. 끄는 동안 React 를 거치지 않고 요소의 모양만 바꾼다.

import { cssPolygon, foldAt, half, outline, type Pt, type Shape, wayOff } from "@/lib/peel";
import { over } from "./over";

export interface Sheet {
  host: HTMLElement;
  /** 바닥에 지는 그림자 */
  cast: HTMLElement;
  front: HTMLElement;
  back: HTMLElement;
  /** 접힌 선 옆 그늘(앞면) */
  shade: HTMLElement;
  /** 말린 종이의 빛(뒷면) */
  shine: HTMLElement;
}

type Touch = Pick<PointerEvent, "clientX" | "clientY" | "pointerId" | "button" | "timeStamp" | "target">;

export interface Peeler {
  /** 뗄 차례가 됐는지 알린다. nudge 면 잠시 뒤 모서리를 한 번 들썩여 뗄 수 있다고 알려 준다 */
  turn: (live: boolean, nudge: boolean) => void;
  /** 마저 떼어 날려 보낸다 */
  off: () => void;
  down: (e: Touch) => void;
  move: (e: Touch) => void;
  up: (e: Touch) => void;
  cancel: (e: Touch) => void;
  stop: () => void;
}

/** 이만큼 들리면 놓아도 마저 떨어진다 */
const ENOUGH = 0.3;
const REST: Pt = [-38, -30];
/** 그림자가 스티커 밖으로 번지는 폭 */
const SPREAD = 32;
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const out = (t: number) => 1 - (1 - t) ** 3;
const inOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const buzz = (ms: number) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // 진동을 막아 둔 기기
  }
};

export const createPeeler = (sheet: Sheet, shape: Shape, tilt: number, onOff: () => void): Peeler => {
  const { host, cast, front, back, shade, shine } = sheet;
  let w = 0;
  let h = 0;
  let poly: Pt[] = [];
  /** 들린 모서리가 지금 있는 자리 — null 이면 다 붙어 있다 */
  let at: Pt | null = null;
  /** 들린 넓이의 몫 */
  let lifted = 0;
  let raf = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let live = false;
  let busy = false;
  let touched = false;
  let stopped = false;
  let drag: { id: number; from: Pt; base: Pt; corner: boolean; on: boolean; last: Pt; time: number; speed: number } | null = null;

  const rest = (): Pt => [w + REST[0], h + REST[1]];

  const draw = (to: Pt | null) => {
    if (poly.length === 0) return;
    at = to;
    const fold = to ? foldAt(poly, [w, h], to) : null;
    lifted = fold?.off ?? 0;
    if (!fold || fold.lifted.length < 3) {
      front.style.clipPath = cssPolygon(poly);
      cast.style.clipPath = "none";
      back.style.visibility = "hidden";
      shade.style.opacity = "0";
      return;
    }
    front.style.clipPath = cssPolygon(fold.front);
    // 그림자는 스티커 밖으로 번지니 넉넉한 네모에서 들린 쪽만 잘라 낸다
    cast.style.clipPath = cssPolygon(half([[-SPREAD, -SPREAD], [w + SPREAD, -SPREAD], [w + SPREAD, h + SPREAD], [-SPREAD, h + SPREAD]], fold.mid, fold.toward));
    back.style.visibility = "visible";
    back.style.clipPath = cssPolygon(fold.lifted);
    back.style.transform = `matrix(${fold.matrix.map((v) => v.toFixed(5)).join(",")})`;
    // 두 띠는 접힌 선을 따라 눕힌다. 앞면의 그늘은 끄는 쪽으로, 뒷면의 빛은 모서리 쪽으로 퍼진다.
    const turn = Math.atan2(fold.toward[1], fold.toward[0]);
    const far = Math.hypot(w - fold.mid[0], h - fold.mid[1]);
    const lay = `translate(${fold.mid[0].toFixed(2)}px, ${fold.mid[1].toFixed(2)}px)`;
    shade.style.opacity = String(Math.min(1, 0.35 + far / 160));
    shade.style.transform = `${lay} rotate(${turn}rad) scaleX(${Math.min(1.6, 0.4 + far / 120).toFixed(3)})`;
    shine.style.transform = `${lay} rotate(${turn + Math.PI}rad) scaleX(${Math.min(1.8, 0.35 + far / 110).toFixed(3)})`;
  };

  /** 지금 자리에서 to 까지 ms 동안. 끝나면 다음 일 */
  const run = (to: Pt, ms: number, ease: (t: number) => number, then?: () => void) => {
    cancelAnimationFrame(raf);
    const from = at ?? [w, h];
    const start = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - start) / ms));
      const e = ease(k);
      draw([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]);
      if (k < 1) raf = requestAnimationFrame(step);
      else then?.();
    };
    raf = requestAnimationFrame(step);
  };

  /** 모서리를 한 번 들썩인다 */
  const hint = (up: number, down: number) => {
    const r = rest();
    run([r[0] - 34, r[1] - 18], up, out, () => run(r, down, out));
  };

  const off = () => {
    if (busy) return;
    busy = true;
    clearTimeout(timer);
    if (still()) return onOff();
    const now = at ?? rest();
    const dx = now[0] - w;
    const dy = now[1] - h;
    const dist = Math.hypot(dx, dy) || 1;
    // 거의 들리지 않은 채 눌렀으면 자연스러운 쪽(왼쪽 위)으로, 끌던 중이면 끌던 쪽으로
    const n: Pt = lifted > 0.06 ? [dx / dist, dy / dist] : [-0.86, -0.51];
    const way = wayOff(poly, [w, h], n) + 8;
    const left = Math.max(0.25, 1 - lifted);
    run([w + n[0] * way, h + n[1] * way], 130 + 330 * left, inOut, () => {
      buzz(14);
      const fly = host.animate(
        [
          { transform: `rotate(${tilt}deg)`, opacity: 1 },
          { transform: `translate(${n[0] * 150}px, ${n[1] * 170 - 30}px) rotate(${tilt - 16}deg)`, opacity: 0 },
        ],
        { duration: 210, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" },
      );
      over([fly], 500).then(
        () => {
          if (!stopped) onOff();
        },
        () => {},
      );
    });
  };

  /** 칸 크기를 재고 모양을 오린다 — 감춰진 동안(폭 0)에는 앞서 잰 것을 둔다 */
  const measure = () => {
    if (host.offsetWidth === 0 || (w === host.offsetWidth && h === host.offsetHeight)) return;
    w = host.offsetWidth;
    h = host.offsetHeight;
    poly = outline(shape, w, h);
    if (!drag && !busy) draw(live ? rest() : null);
  };
  measure();
  const watch = new ResizeObserver(measure);
  watch.observe(host);

  /** 화면의 점 → 기울기 전 스티커 안의 점 */
  const local = (e: Touch): Pt => {
    const r = host.getBoundingClientRect();
    const a = (-tilt * Math.PI) / 180;
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    return [dx * Math.cos(a) - dy * Math.sin(a) + w / 2, dx * Math.sin(a) + dy * Math.cos(a) + h / 2];
  };

  return {
    off,

    turn: (next, nudge) => {
      live = next;
      clearTimeout(timer);
      if (!live || busy || w === 0) return;
      if (still()) return draw(rest());
      run(rest(), 240, out);
      if (!nudge) return;
      timer = setTimeout(() => {
        if (!touched && !busy) hint(420, 520);
      }, 1100);
    },

    down: (e) => {
      if (!live || busy || e.button !== 0 || (e.target as Element).closest("a")) return;
      const p = local(e);
      const corner = p[0] > w - 104 && p[1] > h - 92;
      cancelAnimationFrame(raf);
      touched = true;
      drag = { id: e.pointerId, from: p, base: at ?? rest(), corner, on: false, last: p, time: e.timeStamp, speed: 0 };
      if (corner) host.setPointerCapture(e.pointerId);
    },

    move: (e) => {
      const d = drag;
      if (!d || d.id !== e.pointerId) return;
      const p = local(e);
      if (!d.on) {
        if (Math.hypot(p[0] - d.from[0], p[1] - d.from[1]) < 6) return;
        d.on = true;
        host.setPointerCapture(e.pointerId);
        buzz(6);
      }
      const dt = Math.max(1, e.timeStamp - d.time);
      d.speed = d.speed * 0.6 + (Math.hypot(p[0] - d.last[0], p[1] - d.last[1]) / dt) * 0.4;
      d.last = p;
      d.time = e.timeStamp;
      // 모서리를 잡았으면 손가락을 그대로, 가운데를 끌었으면 모서리가 같은 만큼 따라온다
      draw(d.corner ? p : [d.base[0] + p[0] - d.from[0], d.base[1] + p[1] - d.from[1]]);
    },

    up: (e) => {
      const d = drag;
      if (!d || d.id !== e.pointerId) return;
      drag = null;
      // 끌지 않고 누르기만 했다 — 모서리면 떼고, 가운데면 어디를 잡을지 알려 준다.
      // 단추의 click 은 오지 않는다(손가락을 스티커 전체가 붙잡고 있다)
      if (!d.on) return d.corner ? off() : hint(260, 420);
      if (lifted > ENOUGH || (lifted > 0.1 && d.speed > 0.75)) off();
      else run(rest(), 300, out);
    },

    cancel: (e) => {
      if (drag?.id !== e.pointerId) return;
      drag = null;
      run(rest(), 260, out);
    },

    stop: () => {
      stopped = true;
      watch.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    },
  };
};
