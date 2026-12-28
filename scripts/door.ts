// 문 앞에 놓인 상자 — 제 사진이 없는 사람이 스티커를 붙여 보는 그림. 사진이 아니라 CSS 로 세운 상자를 찍은 것이다.
//   node scripts/door.ts  →  public/door.webp

import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { ROOT } from "./glyphs.ts";

const W = 960;
const H = 1200;
/** 상자의 너비 · 높이 · 깊이 */
const [w, h, d] = [600, 200, 460];
const kraft = `data:image/webp;base64,${(await readFile(path.join(ROOT, "public/kraft.webp"))).toString("base64")}`;

const face = (name: string, width: number, height: number, turn: string, shade: string, inner = "") =>
  `<div class="f ${name}" style="width:${width}px;height:${height}px;margin:${-height / 2}px 0 0 ${-width / 2}px;transform:${turn};background-image:${shade},url(${kraft})">${inner}</div>`;

const care = `<svg viewBox="0 0 176 56" width="150" style="position:absolute;right:26px;bottom:20px;opacity:.62;mix-blend-mode:multiply"><g fill="#2b1d12"><path d="M16 6 26 20h-6v22h-8V20H6zM40 6l10 14h-6v22h-8V20h-6zM4 47h48v4H4z"/><path d="M87 9a27 27 0 0 1 27 23c-3-3.500-8-3.500-11 0-3.500-3.500-9-3.500-12 0h-1.800v13a7 7 0 0 1-14 0h4a3 3 0 0 0 6 0V32H83c-3-3.500-8.500-3.500-12 0-3-3.500-8-3.500-11 0A27 27 0 0 1 87 9z"/><path d="M134 4h30l-2 16c-1 8-5.500 12.500-10.500 13.600V47H160v4h-22v-4h8.500V33.600C141.500 32.500 137 28 136 20z"/></g></svg>`;
const bars = Array.from({ length: 34 }, (_, i) => `<rect x="${i * 4}" width="${[1, 2.6, 1.6, 2, 1.2][(i * 7) % 5]}" height="34"/>`).join("");
/** 이름도 주소도 없는 송장 */
const bill = `<div class="bill"><svg viewBox="0 0 136 34" width="136" height="34">${bars}</svg><i style="width:78%"></i><i style="width:56%"></i><i style="width:66%"></i></div>`;

const html = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:${W}px;height:${H}px;overflow:hidden;background:#77736c}
.eye{position:absolute;inset:0;perspective:1500px;perspective-origin:50% 8%}
.world{position:absolute;left:50%;top:57%;width:0;height:0;transform-style:preserve-3d;transform:rotateX(-54deg) rotateY(-13deg)}
.world>*{position:absolute;transform-style:preserve-3d}
.floor{width:2600px;height:2600px;margin:-1300px 0 0 -1300px;transform:translateY(${h / 2 + 6}px) rotateX(90deg);
  background:linear-gradient(#0000 0 0),repeating-linear-gradient(0deg,#6e6a62 0 5px,#0000 5px 400px),repeating-linear-gradient(90deg,#6e6a62 0 5px,#0000 5px 400px),radial-gradient(circle at 45% 48%,#cbc6ba,#a19c91 62%)}
.shadow{width:${w + 150}px;height:${d + 140}px;margin:${-(d + 140) / 2}px 0 0 ${-(w + 150) / 2}px;transform:translateY(${h / 2 + 4}px) translate3d(-46px,0,34px) rotateX(90deg);background:rgb(24 18 10/.62);filter:blur(34px);border-radius:60px}
.touch{width:${w + 14}px;height:${d + 14}px;margin:${-(d + 14) / 2}px 0 0 ${-(w + 14) / 2}px;transform:translateY(${h / 2 + 2}px) rotateX(90deg);background:rgb(20 14 6/.85);filter:blur(7px)}
.door{width:2600px;height:1500px;margin:-1500px 0 0 -1300px;transform:translateY(${h / 2 + 6}px) translateZ(-${d / 2 + 96}px);background:linear-gradient(#0000 0 0) , linear-gradient(90deg,#4a4640,#5a554d 40%,#514c45 70%,#443f39)}
.door::before{content:"";position:absolute;left:0;right:0;bottom:0;height:46px;background:linear-gradient(#96918a,#6d6861 40%,#57524b)}
.door::after{content:"";position:absolute;left:640px;right:560px;bottom:46px;height:1300px;background:linear-gradient(100deg,#5e6d6b,#4b5a59 45%,#3f4d4c);box-shadow:0 0 0 14px #37423f,inset 0 0 60px rgb(0 0 0/.35)}
.f{position:absolute;left:0;top:0;background-size:auto,430px;backface-visibility:hidden}
.box{width:0;height:0;transform-style:preserve-3d}
.tape{position:absolute;left:0;right:0;top:50%;height:74px;margin-top:-37px;background:linear-gradient(90deg,rgb(255 255 255/.05),rgb(255 255 255/.3) 34%,rgb(255 255 255/.04) 52%,rgb(255 255 255/.16) 78%,#0000),linear-gradient(rgb(255 250 235/.5) 0 2px,#0000 2px calc(100% - 2px),rgb(70 38 8/.35) calc(100% - 2px)),rgb(176 124 62/.86)}
.down{position:absolute;top:0;width:74px;height:62px;background:linear-gradient(90deg,rgb(255 255 255/.28),#0000 40%),rgb(158 107 50/.92)}
.bill{position:absolute;left:34px;top:34px;width:180px;padding:13px 14px;background:#f4f1e9;box-shadow:0 1px 3px rgb(50 30 10/.5);rotate:-1.5deg}
.bill svg{display:block;fill:#1d1812;margin-bottom:9px}
.bill i{display:block;height:7px;margin-top:7px;background:#b9b2a4}
.light{position:absolute;inset:0;background:radial-gradient(70% 55% at 62% 30%,rgb(255 244 220/.34),#0000 70%),linear-gradient(200deg,#0000 45%,rgb(20 14 8/.42)),radial-gradient(120% 90% at 50% 45%,#0000 62%,rgb(10 8 6/.5));mix-blend-mode:normal}
</style><div class="eye"><div class="world">
<div class="floor"></div><div class="door"></div><div class="shadow"></div><div class="touch"></div></div></div>
<!-- 번진 그림자는 앞뒤가 가려지지 않는다. 상자는 맨 앞이니 따로 세워 겹친다 -->
<div class="eye"><div class="world"><div class="box">
${face("top", w, d, `translateY(${-h / 2}px) rotateX(90deg)`, "linear-gradient(115deg,rgb(255 240 210/.34),rgb(255 240 210/.05) 60%)", `<div class="tape"></div>`)}
${face("front", w, h, `translateZ(${d / 2}px)`, "linear-gradient(rgb(70 40 12/.3),rgb(60 34 10/.5))", `${care}${bill}`)}
${face("left", d, h, `rotateY(-90deg) translateZ(${w / 2}px)`, "linear-gradient(rgb(50 28 8/.42),rgb(40 22 6/.6))", `<div class="down" style="left:${d / 2 - 37}px"></div>`)}
${face("right", d, h, `rotateY(90deg) translateZ(${w / 2}px)`, "linear-gradient(rgb(60 34 10/.1),rgb(50 28 8/.32))", `<div class="down" style="left:${d / 2 - 37}px"></div>`)}
</div></div></div><div class="light"></div>`;

const browser = await chromium.launch(process.env.CI ? {} : { channel: "chrome" });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: "load" });
const shot = await page.screenshot();
await browser.close();

// 휴대폰으로 찍은 것처럼 아주 옅은 알갱이를 얹는다
const grain = await sharp({ create: { width: W, height: H, channels: 3, background: "#808080", noise: { type: "gaussian", mean: 128, sigma: 9 } } }).png().toBuffer();
const file = path.join(ROOT, "public/door.webp");
const { size } = await sharp(shot).composite([{ input: grain, blend: "soft-light" }]).webp({ quality: 74, effort: 6 }).toFile(file);
console.log(`${path.relative(ROOT, file)}  ${Math.round(size / 1024)}KB`);
