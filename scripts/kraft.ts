// 골판지 겉면 — 이어 붙여도 이음매가 보이지 않는 한 장을 셈으로 그린다(사진 아님).
//   node scripts/kraft.ts  →  public/kraft.webp

import path from "node:path";
import sharp from "sharp";

const N = 512;
let seed = 20261224;
const rnd = () => {
  seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x9e3779b9) | 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 13), 3266489909);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
};

/** 끝과 끝이 이어지는 얼룩 — 칸 수가 적을수록 큰 얼룩 */
const cloud = (cells: number): ((x: number, y: number) => number) => {
  const grid = Array.from({ length: cells * cells }, rnd);
  const at = (i: number, j: number) => grid[((j + cells) % cells) * cells + ((i + cells) % cells)]!;
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (x, y) => {
    const u = (x / N) * cells;
    const v = (y / N) * cells;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const a = ease(u - i);
    const b = ease(v - j);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b - 0.5;
  };
};

const big = cloud(4);
const mid = cloud(16);
const fine = cloud(128);
const light = new Float32Array(N * N);
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    // 골 — 세로로 아주 옅은 줄이 서른두 번
    const flute = Math.sin((x / N) * Math.PI * 2 * 32) * 0.9;
    light[y * N + x] = big(x, y) * 9 + mid(x, y) * 7 + fine(x, y) * 9 + (rnd() - 0.5) * 9 + flute;
  }

// 섬유 — 짧고 가는 올. 끝에서 넘치면 반대쪽에서 이어진다.
for (let n = 0; n < 2600; n++) {
  const long = 6 + rnd() * 34;
  const turn = (rnd() - 0.5) * 1.5;
  const bend = (rnd() - 0.5) * 0.05;
  const deep = (rnd() < 0.62 ? -1 : 1) * (4 + rnd() * 15);
  let x = rnd() * N;
  let y = rnd() * N;
  let a = turn;
  for (let s = 0; s < long; s++) {
    const fade = Math.sin((s / long) * Math.PI);
    const i = ((Math.round(y) + N) % N) * N + ((Math.round(x) + N) % N);
    light[i] = light[i]! + deep * fade;
    a += bend;
    x += Math.cos(a);
    y += Math.sin(a);
  }
}

const rgb = Buffer.alloc(N * N * 3);
const BASE = [203, 163, 112];
for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = Math.max(0, Math.min(255, Math.round(BASE[c]! + light[i]! * (c === 2 ? 0.86 : 1))));

const file = path.resolve(import.meta.dirname, "../public/kraft.webp");
const info = await sharp(rgb, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 84 }).toFile(file);
// 공유 그림의 바탕 — 그림을 그리는 쪽이 webp 를 읽지 못해 jpg 로 한 장 더
const tile = await sharp(rgb, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#cba370" } })
  .composite([{ input: tile, tile: true }])
  .jpeg({ quality: 72 })
  .toFile(path.resolve(import.meta.dirname, "../app/fonts/kraft-og.jpg"));
console.log(`${file} ${(info.size / 1024).toFixed(0)}KB`);
