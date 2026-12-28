"use client";

// 스티커를 그림으로 — 겉면에 붙은 것(sticker.module.css)과 같은 색과 모양을 캔버스에 다시 그린다.

import { BIG } from "@/lib/big";
import { type Day, monthDayWeek } from "@/lib/dates";
import type { Look } from "@/lib/looks";
import { outline, type Pt } from "@/lib/peel";
import { cornerOf, type Spot } from "@/lib/place";

interface Ink {
  stock: string;
  text: string;
  band: string;
  bandText: string;
  /** '다만,' 과 그림 문자의 색 */
  loud: string;
}
export const INKS: Record<Look["tone"], Ink> = {
  yellow: { stock: "#ffce1b", text: "#17130f", band: "#17130f", bandText: "#ffce1b", loud: "#17130f" },
  white: { stock: "#fdfcf8", text: "#17130f", band: "#cf2418", bandText: "#fff", loud: "#cf2418" },
  orange: { stock: "#ff7a1f", text: "#17130f", band: "#fffdf5", bandText: "#17130f", loud: "#17130f" },
  black: { stock: "#1a1611", text: "#fff7e2", band: "#ffce1b", bandText: "#17130f", loud: "#ffce1b" },
  red: { stock: "#cf2418", text: "#fff", band: "#fff", bandText: "#a5170d", loud: "#fff" },
};

/** 그리는 크기의 몇 배로 찍어 두나 — 큰 사진에서도 글자가 뭉개지지 않게 */
const DENSE = 2.5;

const fonts = () => {
  const css = getComputedStyle(document.documentElement);
  return { big: css.getPropertyValue("--font-big"), body: css.getPropertyValue("--font-body") };
};
/** 캔버스는 아직 안 온 글꼴을 기다려 주지 않는다 */
export const readyFonts = async (text: string): Promise<void> => {
  const { big, body } = fonts();
  await Promise.all([document.fonts.load(`52px ${big}`, BIG.but), document.fonts.load(`800 20px ${body}`, text)]).catch(() => {});
};

/** 사진에 얹을 종이 한 장 */
export interface Sheet {
  canvas: HTMLCanvasElement;
  /** 세로 ÷ 가로 */
  ratio: number;
  /** 오린 모양 — 너비를 1 로 */
  shape: readonly Pt[];
}
const made = (canvas: HTMLCanvasElement, poly: readonly Pt[], w: number, h: number): Sheet => ({ canvas, ratio: h / w, shape: poly.map(([x, y]) => [x / w, y / w]) });

const sheetOf = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * DENSE);
  canvas.height = Math.round(h * DENSE);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(DENSE, DENSE);
  ctx.textBaseline = "alphabetic";
  return [canvas, ctx];
};
const trace = (ctx: CanvasRenderingContext2D, poly: readonly Pt[]) => {
  ctx.beginPath();
  poly.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
};
const slab = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[]) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

/** 낱말째 줄을 바꾼다 */
const wrap = (ctx: CanvasRenderingContext2D, text: string, width: number): string[] => {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      out.push(line);
      line = word;
    } else line = next;
  }
  return line ? [...out, line] : out;
};
/** 칸에 드는 가장 큰 글자로 */
const fill = (ctx: CanvasRenderingContext2D, text: string, body: string, box: { x: number; y: number; w: number; h: number }, max: number) => {
  for (let size = max; ; size -= 0.5) {
    ctx.font = `800 ${size}px ${body}`;
    const lines = wrap(ctx, text, box.w);
    const step = size * 1.36;
    if (size > 11 && (lines.length * step > box.h || lines.some((l) => ctx.measureText(l).width > box.w))) continue;
    const top = box.y + (box.h - lines.length * step) / 2 + size * 1.04;
    lines.forEach((l, i) => ctx.fillText(l, box.x, top + i * step));
    return;
  }
};
/** 한 줄로 — 넘치면 줄인다 */
const oneLine = (ctx: CanvasRenderingContext2D, text: string, font: (size: number) => string, size: number, x: number, y: number, width: number) => {
  ctx.font = font(size);
  const over = ctx.measureText(text).width / width;
  if (over > 1) ctx.font = font(size / over);
  ctx.fillText(text, x, y);
};

const picture = async (svg: SVGElement, ink: Ink): Promise<HTMLImageElement | null> => {
  const text = new XMLSerializer().serializeToString(svg).replaceAll("currentColor", ink.loud).replace(/var\(--mark-cut, ?#fff\)/g, ink.stock);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  try {
    await img.decode();
    return img;
  } catch {
    return null;
  }
};

export interface Words {
  look: Look;
  band: string;
  quote: string;
  source: string;
  /** 무엇에 대한 말인지 */
  label: string;
  /** 그 그림 문자 */
  mark: SVGElement | null;
}

export const paintSticker = async ({ look, band, quote, source, label, mark }: Words): Promise<Sheet> => {
  const { big, body } = fonts();
  const ink = INKS[look.tone];
  const [w, h] = [360, quote.length > 84 ? 276 : 236];
  const [canvas, ctx] = sheetOf(w, h);
  const poly = outline(look.shape, w, h);
  trace(ctx, poly);
  ctx.clip();
  ctx.fillStyle = ink.stock;
  ctx.fillRect(0, 0, w, h);

  // 띠와 안쪽 테두리는 색마다 다르다
  let top = 38;
  ctx.fillStyle = ink.band;
  if (look.tone === "yellow") {
    slab(ctx, 5, 5, w - 10, 36, [11, 11, 0, 0]);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = ink.text;
    slab(ctx, 6.25, 6.25, w - 12.500, h - 12.500, 11);
    ctx.stroke();
    top = 41;
  } else if (look.tone === "white") {
    ctx.fillRect(0, 0, w, 40);
    ctx.lineWidth = 9;
    ctx.strokeStyle = ink.band;
    trace(ctx, poly);
    ctx.stroke();
    ctx.lineWidth = 18;
    ctx.stroke();
    top = 40;
  } else if (look.tone === "orange") {
    ctx.fillRect(14, 14, w - 28, 31);
    top = 45;
  } else if (look.tone === "black") {
    ctx.fillRect(0, 0, w, 48);
    ctx.fillStyle = ink.stock;
    for (let x = -14; x < w + 14; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 13);
      ctx.lineTo(x + 13, 0);
      ctx.lineTo(x + 27, 0);
      ctx.lineTo(x + 14, 13);
      ctx.fill();
    }
    top = 48;
  } else {
    slab(ctx, 16, 17, w - 32, 31, 16);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgb(255 255 255 / 0.75)";
    ctx.setLineDash([7, 5]);
    slab(ctx, 7, 7, w - 14, h - 14, 32);
    ctx.stroke();
    ctx.setLineDash([]);
    top = 48;
  }
  ctx.fillStyle = ink.bandText;
  ctx.textAlign = "center";
  oneLine(ctx, band, (size) => `800 ${size}px ${body}`, 16, w / 2, top - 11, w - 56);

  ctx.textAlign = "left";
  ctx.fillStyle = ink.loud;
  ctx.font = `54px ${big}`;
  ctx.fillText(BIG.but, 21, top + 54);
  const img = mark ? await picture(mark, ink) : null;
  if (img) ctx.drawImage(img, w - 66, top + 9, 40, 40);
  ctx.font = `800 12.5px ${body}`;
  ctx.textAlign = "center";
  ctx.fillText(label, w - 46, top + 64);

  ctx.textAlign = "left";
  ctx.fillStyle = ink.text;
  const foot = look.tone === "red" ? 24 : 18;
  fill(ctx, quote, body, { x: 23, y: top + 68, w: w - 48, h: h - top - 68 - foot - 20 }, 25);
  oneLine(ctx, source, (size) => `800 ${size}px ${body}`, 12.5, look.tone === "red" ? 28 : 23, h - foot, w - 60);

  // 종이에 비친 빛
  const gloss = ctx.createLinearGradient(0, 0, w, h);
  gloss.addColorStop(0, "rgb(255 255 255 / 0.2)");
  gloss.addColorStop(0.4, "rgb(255 255 255 / 0)");
  gloss.addColorStop(1, "rgb(40 20 5 / 0.12)");
  ctx.fillStyle = gloss;
  ctx.fillRect(0, 0, w, h);
  return made(canvas, poly, w, h);
};

/** 돌려보낼 수 있는 마지막 날을 적은 딱지 */
export const paintDue = (deadline: Day): Sheet => {
  const { body } = fonts();
  const [w, h] = [320, 142];
  const [canvas, ctx] = sheetOf(w, h);
  ctx.fillStyle = "#fbfaf5";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#17130f";
  ctx.fillRect(0, 0, w, 40);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#17130f";
  ctx.strokeRect(2.5, 2.5, w - 5, h - 5);
  ctx.fillStyle = "#ffce1b";
  oneLine(ctx, "포장을 뜯어도 반품할 수 있습니다", (size) => `800 ${size}px ${body}`, 18, 16, 27, w - 32);
  ctx.fillStyle = "#17130f";
  oneLine(ctx, `${monthDayWeek(deadline)}까지`, (size) => `800 ${size}px ${body}`, 40, 15, 88, w - 30);
  oneLine(ctx, "켜기 전에 정하세요.", (size) => `800 ${size}px ${body}`, 17, 16, 119, w - 32);
  return made(canvas, [[0, 0], [w, 0], [w, h], [0, h]], w, h);
};

const MAX_SIDE = 1600;
/** 고른 사진을 캔버스로 — 다시 그리면서 찍은 곳 같은 사진 정보가 떨어져 나간다 */
export const readPhoto = async (from: Blob | string): Promise<HTMLCanvasElement> => {
  const url = typeof from === "string" ? from : URL.createObjectURL(from);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const by = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * by));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * by));
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    if (typeof from !== "string") URL.revokeObjectURL(url);
  }
};

/** 보기 사진을 못 받았을 때 — 맨 상자 종이 색 */
export const blankPhoto = (): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#cba370";
  ctx.fillRect(0, 0, 960, 1200);
  return canvas;
};

/** 사진의 밝고 어두운 곳만 남긴 작은 그림 — 스티커에 곱하면 그 자리의 그늘을 받는다 */
export const lightOf = (photo: HTMLCanvasElement): HTMLCanvasElement => {
  const w = 40;
  const h = Math.max(1, Math.round((w * photo.height) / photo.width));
  const small = document.createElement("canvas");
  small.width = w;
  small.height = h;
  const ctx = small.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(photo, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const lum = Array.from({ length: w * h }, (_, i) => 0.3 * data.data[i * 4]! + 0.59 * data.data[i * 4 + 1]! + 0.11 * data.data[i * 4 + 2]!);
  // 가장 밝은 데가 아니라 밝은 편인 데를 흰 종이로 본다 — 번쩍이는 등 하나에 모두 어두워지지 않게
  const white = [...lum].sort((a, b) => a - b)[Math.floor(lum.length * 0.8)]!;
  lum.forEach((v, i) => {
    const k = Math.round(255 * Math.min(1, Math.max(0.58, 0.45 + (0.55 * v) / Math.max(1, white))));
    data.data.set([k, k, k, 255], i * 4);
  });
  ctx.putImageData(data, 0, 0);
  return small;
};

export interface Scene {
  photo: HTMLCanvasElement;
  light: HTMLCanvasElement;
  /** 밑에 깔린 것부터 */
  put: readonly { id: string; spot: Spot }[];
  sheets: ReadonlyMap<string, Sheet>;
  /** 고른 것 — 테두리와 손잡이를 그린다 */
  pick: string | null;
}

/** 사진 한 장과 그 위의 종이들. w 는 그릴 너비 */
export const scene = (ctx: CanvasRenderingContext2D, w: number, { photo, light, put, sheets, pick }: Scene) => {
  const h = (w * photo.height) / photo.width;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(photo, 0, 0, w, h);
  for (const { id, spot } of put) {
    const sheet = sheets.get(id);
    if (!sheet) continue;
    const size = spot.size * w;
    const path = new Path2D();
    sheet.shape.forEach(([x, y], i) => (i === 0 ? path.moveTo((x - 0.5) * size, (y - sheet.ratio / 2) * size) : path.lineTo((x - 0.5) * size, (y - sheet.ratio / 2) * size)));
    path.closePath();
    ctx.save();
    ctx.translate(spot.x * w, spot.y * w);
    ctx.rotate(spot.turn);
    ctx.save();
    ctx.shadowColor = "rgb(30 16 4 / 0.55)";
    ctx.shadowBlur = size * 0.035;
    ctx.shadowOffsetY = size * 0.014;
    ctx.fillStyle = "#17130f";
    ctx.fill(path);
    ctx.restore();
    ctx.drawImage(sheet.canvas, -size / 2, (-size * sheet.ratio) / 2, size, size * sheet.ratio);
    // 그 자리의 그늘을 종이에도
    ctx.clip(path);
    ctx.rotate(-spot.turn);
    ctx.translate(-spot.x * w, -spot.y * w);
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(light, 0, 0, w, h);
    ctx.restore();
  }
  const mine = put.find((p) => p.id === pick);
  const sheet = mine && sheets.get(mine.id);
  if (!mine || !sheet) return;
  const size = mine.spot.size * w;
  const thin = Math.max(2, w / 260);
  ctx.save();
  ctx.translate(mine.spot.x * w, mine.spot.y * w);
  ctx.rotate(mine.spot.turn);
  ctx.lineWidth = thin;
  ctx.setLineDash([thin * 4, thin * 3]);
  ctx.strokeStyle = "#fff";
  ctx.strokeRect(-size / 2 - thin * 3, (-size * sheet.ratio) / 2 - thin * 3, size + thin * 6, size * sheet.ratio + thin * 6);
  ctx.restore();
  const [cx, cy] = cornerOf(mine.spot, sheet.ratio);
  ctx.beginPath();
  ctx.arc(cx * w, cy * w, thin * 6, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.lineWidth = thin * 1.6;
  ctx.strokeStyle = "#17130f";
  ctx.stroke();
};
