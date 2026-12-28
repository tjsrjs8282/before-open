// 두 말이 같은 이야기인지 낱말로 견준다. 뜻을 읽는 것이 아니라 겹치는 낱말의 수만 본다.

/** 무슨 이야기인지 알려 주지 않는 말들 */
const EMPTY =
  /^(?:있습|있어|있다|있는|없습|없어|없다|없는|합니|해요|하는|입니|이에|예요|편이|편입|점은|점을|점이|다소|조금|매우|상당|비교|사용|제품|모델|기기|감안|고려|참고|주의|필요|아쉬|부족|단점|불편|부담|어렵|어려|좋습|좋아|좋은|맞습|맞아|경우|때문|다른|일부|여러|기본|보다|대비|수준|정도|평가|의견|후기|구매|위해|통해|이라|라서|이므|그래|하지|다만)$/;

/** 낱말 앞머리만 남긴다 — '배터리가' 와 '배터리는' 을 같게 본다 */
export const stems = (text: string): Set<string> => new Set((text.match(/[가-힣]{2,}|[a-z0-9]{2,}/gi) ?? []).map((w) => w.toLowerCase().slice(0, 2)).filter((w) => !EMPTY.test(w)));

/** 겹치는 낱말의 수와, 짧은 쪽에서 그것이 차지하는 몫 */
const shared = (x: ReadonlySet<string>, y: ReadonlySet<string>): { same: number; rate: number } => {
  let same = 0;
  for (const w of x) if (y.has(w)) same++;
  return { same, rate: same / Math.max(1, Math.min(x.size, y.size)) };
};

/** 같은 갈래 안에서 — 닮으면 같은 이야기로 본다 */
export const alike = (a: string, b: string): boolean => {
  const { same, rate } = shared(stems(a), stems(b));
  return rate > 0.5 || (same >= 2 && rate >= 0.4);
};

/** 갈래가 갈렸어도 같은 이야기 — '훈련 분석은 가민보다 얕다' 와 '러닝 분석 기능은 가민보다 얕다'. 더 많이 닮아야 한다 */
export const twins = (a: string, b: string): boolean => {
  const { same, rate } = shared(stems(a), stems(b));
  return (same >= 3 && rate >= 0.5) || (same >= 2 && rate >= 0.75);
};

/** 뽑지 못한 말의 낱말만 적어 둔다. 갈래 이름과 섞이지 않게 앞에 표를 붙인다 */
export const MARK = "~";
export const traceOf = (text: string): string => MARK + [...stems(text)].join(" ");
/** 적어 둔 낱말이 이 말과 겹치나 — '하지 않았다' 고 잘못 말하지 않으려는 것이라 둘만 겹쳐도 그렇다고 본다 */
export const echoes = (trace: string, quote: string): boolean => {
  if (!trace.startsWith(MARK)) return false;
  const { same, rate } = shared(new Set(trace.slice(MARK.length).split(" ").filter(Boolean)), stems(quote));
  return same >= 2 || rate > 0.5;
};
