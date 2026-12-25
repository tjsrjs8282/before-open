"use client";

// 상자가 열리는 움직임. 겉면을 그대로 두 장 베껴 테이프 자리에서 위아래로 가르고, 저마다 바깥쪽으로 젖힌다.

import { over } from "./over";

const FLAP = "cubic-bezier(.5,.02,.3,1)";

export const openFlaps = async (lid: HTMLElement, seam: HTMLElement, reveal: () => void): Promise<void> => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    reveal();
    return;
  }
  const box = lid.getBoundingClientRect();
  const cut = seam.getBoundingClientRect();
  const y = cut.top + cut.height / 2 - box.top;

  const stage = document.createElement("div");
  stage.inert = true;
  stage.setAttribute("aria-hidden", "true");
  stage.dataset.still = "";
  stage.style.cssText = "position:fixed;inset:0;z-index:60;overflow:hidden;perspective:1700px;pointer-events:none";
  stage.style.perspectiveOrigin = `50% ${box.top + y}px`;

  const leaves = (["top", "bottom"] as const).map((side) => {
    const leaf = document.createElement("div");
    leaf.style.cssText = `position:absolute;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;transform-style:preserve-3d;transform-origin:50% ${side === "top" ? "0" : "100%"};will-change:transform`;
    const clip = side === "top" ? `inset(0 0 ${box.height - y}px 0)` : `inset(${y}px 0 0 0)`;
    const face = lid.cloneNode(true) as HTMLElement;
    face.removeAttribute("id");
    for (const el of face.querySelectorAll("[id]")) el.removeAttribute("id");
    face.style.cssText += `;position:absolute;inset:0;margin:0;clip-path:${clip};backface-visibility:hidden`;
    const inner = document.createElement("div");
    inner.style.cssText = `position:absolute;inset:0;background:#d8b485 url(/kraft.webp) 0 0/384px;clip-path:${clip};backface-visibility:hidden;transform:rotateX(180deg);transform-origin:50% ${side === "top" ? y / 2 : (box.height + y) / 2}px`;
    leaf.append(face, inner);
    stage.append(leaf);
    return leaf;
  });

  // 겉면 옆에 붙인다 — body 밑에 두면 여백을 정하는 값(--side)이 닿지 않아, 넓은 화면에서 첫 순간에 통째로 옆으로 튄다
  (lid.parentElement ?? document.body).append(stage);
  reveal();
  try {
    const moves = leaves.map((leaf, i) =>
      leaf.animate(
        [
          { transform: "rotateX(0deg)", filter: "brightness(1)" },
          { transform: `rotateX(${i === 0 ? 118 : -118}deg)`, filter: "brightness(.72)" },
        ],
        { duration: 880, delay: i * 70, easing: FLAP, fill: "forwards" },
      ),
    );
    await over(moves, 1600);
  } finally {
    stage.remove();
  }
};
