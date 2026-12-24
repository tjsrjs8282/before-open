// 스티커를 떼는 셈. 모서리를 잡아 끌면 '잡은 점과 원래 모서리'의 수직이등분선에서 종이가 접힌다.
// 접힌 선 앞쪽은 아직 붙은 앞면, 뒤쪽은 선에 비친 뒷면이 된다. 화면 요소를 모르는 순수한 셈만 둔다.

export type Pt = readonly [number, number];

export interface Fold {
  /** 아직 붙어 있는 앞면 */
  front: Pt[];
  /** 들린 부분 — 뒤집기 전의 자리 */
  lifted: Pt[];
  /** 뒷면을 제자리로 비추는 CSS matrix(a, b, c, d, e, f) */
  matrix: readonly [number, number, number, number, number, number];
  /** 접힌 선 위의 한 점과, 끄는 쪽을 보는 단위 벡터 */
  mid: Pt;
  toward: Pt;
  /** 들린 넓이의 몫 0 ~ 1 */
  off: number;
}

export const area = (poly: readonly Pt[]): number => {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]!;
    const [x2, y2] = poly[(i + 1) % poly.length]!;
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
};

/** (p - at)·n >= 0 인 쪽만 남긴다 */
export const half = (poly: readonly Pt[], at: Pt, n: Pt): Pt[] => {
  const side = ([x, y]: Pt) => (x - at[0]) * n[0] + (y - at[1]) * n[1];
  const out: Pt[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    const a = side(p);
    const b = side(q);
    if (a >= 0) out.push(p);
    if ((a >= 0) !== (b >= 0)) {
      const t = a / (a - b);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out;
};

export const foldAt = (poly: readonly Pt[], corner: Pt, to: Pt): Fold | null => {
  const dx = to[0] - corner[0];
  const dy = to[1] - corner[1];
  const dist = Math.hypot(dx, dy);
  if (dist < 0.5) return null;
  const n: Pt = [dx / dist, dy / dist];
  const mid: Pt = [(corner[0] + to[0]) / 2, (corner[1] + to[1]) / 2];
  const lifted = half(poly, mid, [-n[0], -n[1]]);
  const k = 2 * (mid[0] * n[0] + mid[1] * n[1]);
  return {
    front: half(poly, mid, n),
    lifted,
    matrix: [1 - 2 * n[0] * n[0], -2 * n[0] * n[1], -2 * n[0] * n[1], 1 - 2 * n[1] * n[1], k * n[0], k * n[1]],
    mid,
    toward: n,
    off: area(lifted) / Math.max(1e-6, area(poly)),
  };
};

/** 그 방향으로 얼마나 끌어야 다 떨어지나 */
export const wayOff = (poly: readonly Pt[], corner: Pt, n: Pt): number => 2 * Math.max(...poly.map(([x, y]) => (x - corner[0]) * n[0] + (y - corner[1]) * n[1]));

export const cssPolygon = (poly: readonly Pt[]): string =>
  poly.length < 3 ? "polygon(0 0, 0 0, 0 0)" : `polygon(${poly.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(", ")})`;

export type Shape = "round" | "cut" | "pinked" | "ticket" | "pill";

/** 스티커 모양 — 저마다 다른 가위로 오린 것처럼 */
export const outline = (shape: Shape, w: number, h: number): Pt[] => {
  const arc = (cx: number, cy: number, r: number, from: number, steps: number, turn = 1): Pt[] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = from + (turn * (Math.PI / 2) * i) / steps;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt;
    });
  const rounded = (r: number, steps: number): Pt[] => [
    ...arc(r, r, r, Math.PI, steps),
    ...arc(w - r, r, r, -Math.PI / 2, steps),
    ...arc(w - r, h - r, r, 0, steps),
    ...arc(r, h - r, r, Math.PI / 2, steps),
  ];
  switch (shape) {
    case "round":
      return rounded(16, 6);
    case "pill":
      return rounded(Math.min(w, h) * 0.17, 9);
    case "cut": {
      const c = 22;
      return [[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c]];
    }
    case "ticket": {
      // 양옆 가운데가 둥글게 파인 표
      const r = 13;
      const bite = (cx: number, cy: number, from: number): Pt[] =>
        Array.from({ length: 9 }, (_, i) => {
          const a = from - (Math.PI * i) / 8;
          return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt;
        });
      const k = 6;
      const mid = h * 0.7;
      return [[k, 0], [w - k, 0], [w, k], ...bite(w, mid, -Math.PI / 2), [w, h - k], [w - k, h], [k, h], [0, h - k], ...bite(0, mid, Math.PI / 2), [0, k]];
    }
    case "pinked": {
      // 핑킹가위 — 이 하나가 11px 안팎이 되게 변마다 고르게
      const d = 5;
      const edge = (x1: number, y1: number, x2: number, y2: number, nx: number, ny: number): Pt[] => {
        const teeth = Math.max(6, Math.round(Math.hypot(x2 - x1, y2 - y1) / 11));
        return Array.from({ length: teeth * 2 }, (_, i) => {
          const t = i / (teeth * 2);
          const deep = i % 2 === 0 ? 0 : d;
          return [x1 + (x2 - x1) * t + nx * deep, y1 + (y2 - y1) * t + ny * deep] as Pt;
        });
      };
      return [...edge(0, 0, w, 0, 0, 1), ...edge(w, 0, w, h, -1, 0), ...edge(w, h, 0, h, 0, -1), ...edge(0, h, 0, 0, 1, 0)];
    }
  }
};
