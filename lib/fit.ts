// 글이 칸에 다 들어가는 가장 큰 글자 크기를 어림한다. 공유 그림을 그리는 쪽에는 글자 폭을 재는 길이 없다.

/** 글자 하나의 폭(글자 크기의 몫) — Gothic A1 800 을 재고 자간 -0.04em 을 뺀 값 */
const widthOf = (c: string): number => (/[가-힣]/.test(c) ? 0.97 : /[A-Z]/.test(c) ? 0.68 : /[0-9]/.test(c) ? 0.56 : /[a-z]/.test(c) ? 0.51 : /[.,·:’‘]/.test(c) ? 0.34 : 0.6);
const SPACE = 0.26;

/** size 로 적으면 몇 줄이 되나 — 낱말째 넘긴다 */
export const linesAt = (text: string, size: number, width: number): number => {
  let lines = 1;
  let x = 0;
  for (const word of text.split(" ")) {
    const w = [...word].reduce((n, c) => n + widthOf(c), 0) * size;
    if (x > 0 && x + w > width) {
      lines++;
      x = 0;
    }
    x += w + SPACE * size;
  }
  return lines;
};

export const fitSize = (text: string, box: { width: number; height: number; line: number; max: number; min: number }): number => {
  for (let size = box.max; size > box.min; size--) if (linesAt(text, size, box.width) * size * box.line <= box.height) return size;
  return box.min;
};
