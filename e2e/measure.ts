// 화면 하나를 재는 자 — 누르는 것의 높이, 글자의 크기, 글자와 바탕의 대비, 옆으로 넘치는 길이.
// 시험(touch.spec.ts)과 잰 값을 적는 도구(scripts/phone.ts)가 같은 자를 쓴다. 브라우저 안에서 돌리므로 밖의 것을 부르지 않는다.

export interface Measured {
  /** 누르기에 작은 것 · 바탕에 묻히는 글자 · 너무 작은 글자 — 모두 비어 있어야 한다 */
  small: string[];
  faint: string[];
  tiny: string[];
  /** 가장 낮은 단추와 줄(px), 가장 작은 글자(px), 가장 옅은 글자의 대비(크게 찍은 말은 따로), 옆으로 넘친 길이(px) */
  tap: number;
  text: number;
  ratio: number;
  big: number;
  over: number;
}

export const LIMITS = { tap: 43.5, source: 28, text: 11.5, ratio: 4.5, large: 3 } as const;

export const measure = (limits: typeof LIMITS): Measured => {
  // 견본이라고 알리는 띠(role=note)는 진짜 자료로 도는 화면에는 없다
  const seen = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" && !el.closest("[hidden], [inert], noscript, [role=note]");
  };
  // 창이 떠 있으면 그 창만 — 뒤의 화면은 눌리지 않는다
  const root: ParentNode = document.querySelector("dialog[open]") ?? document;
  const label = (el: Element) => (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 30);

  // 단추와 줄은 44px, 여럿이 붙어 있는 출처는 28px. 문장 속의 링크는 글줄을 따른다
  let tap = Infinity;
  const small = [...root.querySelectorAll("a, button, input, summary, textarea")].filter(seen).flatMap((el) => {
    if (getComputedStyle(el).display === "inline") return [];
    const { height } = (el.closest("label") ?? el).getBoundingClientRect();
    const source = el.matches('[class*="_out"]');
    if (!source) tap = Math.min(tap, height);
    return height < (source ? limits.source : limits.tap) ? [`${label(el)} ${height.toFixed(1)}px`] : [];
  });

  const light = (rgb: number[]) => {
    const [r, g, b] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const parse = (color: string) => {
    const n = color.match(/[\d.]+/g)!.map(Number);
    return { rgb: n.slice(0, 3), alpha: n[3] ?? 1 };
  };
  const mix = (top: ReturnType<typeof parse>, under: number[]) => top.rgb.map((v, i) => v * top.alpha + under[i]! * (1 - top.alpha));
  const KRAFT = [204, 164, 113]; // 골판지 그림의 평균색
  const TAPE = [166, 113, 52];
  const behind = (el: Element): number[] => {
    const layers: ReturnType<typeof parse>[] = [];
    let base = KRAFT;
    for (let e: Element | null = el; e; e = e.parentElement) {
      if (e.matches("[data-tape]")) {
        base = TAPE;
        break;
      }
      const style = getComputedStyle(e);
      if (style.backgroundImage.includes("kraft")) break;
      const layer = parse(style.backgroundColor);
      if (layer.alpha > 0) layers.push(layer);
      if (layer.alpha === 1) break;
    }
    return layers.reverse().reduce((under, layer) => mix(layer, under), base);
  };
  const faint = new Set<string>();
  const tiny = new Set<string>();
  let text = Infinity;
  let ratio = Infinity;
  let big = Infinity;
  const walk = document.createTreeWalker(root === document ? document.body : (root as Element), NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    if (!el || !n.textContent!.trim() || !seen(el) || el.closest("script, style, .skip")) continue;
    const style = getComputedStyle(el);
    // 화면에는 보이지 않고 읽어 주기만 하는 글
    if (style.clipPath !== "none") continue;
    const size = parseFloat(style.fontSize);
    const [lo, hi] = [light(behind(el)), light(mix(parse(style.color), behind(el)))].sort((a, b) => a - b);
    const now = (hi! + 0.05) / (lo! + 0.05);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    text = Math.min(text, size);
    if (large) big = Math.min(big, now);
    else ratio = Math.min(ratio, now);
    if (now < (large ? limits.large : limits.ratio)) faint.add(`${n.textContent!.trim().slice(0, 24)} ${now.toFixed(2)}:1`);
    if (size < limits.text) tiny.add(`${n.textContent!.trim().slice(0, 24)} ${size}px`);
  }
  return { small: [...new Set(small)], faint: [...faint], tiny: [...tiny], tap, text, ratio, big, over: document.documentElement.scrollWidth - innerWidth };
};
