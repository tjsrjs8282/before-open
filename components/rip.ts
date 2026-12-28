"use client";

// 칼날이 나오는 소리와 테이프가 갈리는 소리. 소리 파일 없이 그 자리에서 만든다.

let ctx: AudioContext | null = null;
let hiss: AudioBuffer | null = null;

/** 소리는 손으로 누른 바로 그때 깨워야 난다 */
export const wakeSound = (): void => {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    // 소리를 막아 둔 브라우저 — 소리 없이 간다
  }
};

const noise = (c: AudioContext): AudioBuffer => {
  if (hiss) return hiss;
  hiss = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const data = hiss.getChannelData(0);
  // 고르지 않은 알갱이라야 테이프가 드르륵거린다
  let grain = 0;
  for (let i = 0; i < data.length; i++) {
    if (i % 90 === 0) grain = 0.35 + Math.random() * 0.65;
    data[i] = (Math.random() * 2 - 1) * grain;
  }
  return hiss;
};

/** 톱니에 걸려 나오는 칼날 — 딸깍 세 번 */
export const clicks = (n: number): void => {
  if (!ctx || ctx.state !== "running") return;
  for (let i = 0; i < n; i++) {
    const at = ctx.currentTime + i * 0.055;
    const src = ctx.createBufferSource();
    src.buffer = noise(ctx);
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 2600 + i * 260;
    band.Q.value = 2.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.55, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.03);
    src.connect(band).connect(gain).connect(ctx.destination);
    src.start(at, Math.random() * 0.8, 0.04);
  }
};

export interface Rip {
  /** 긋는 빠르기 m/s 에 맞춰 커지고 높아진다. 0 이면 멎는다 */
  pull: (speed: number) => void;
  stop: () => void;
}

export const createRip = (): Rip => {
  if (!ctx) return { pull: () => {}, stop: () => {} };
  const c = ctx;
  const src = c.createBufferSource();
  src.buffer = noise(c);
  src.loop = true;
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 0.8;
  const gain = c.createGain();
  gain.gain.value = 0;
  src.connect(band).connect(gain).connect(c.destination);
  src.start();
  return {
    pull: (speed) => {
      band.frequency.setTargetAtTime(1100 + Math.min(speed, 1.4) * 1700, c.currentTime, 0.03);
      gain.gain.setTargetAtTime(Math.min(0.5, speed * 0.75), c.currentTime, speed > 0 ? 0.02 : 0.05);
    },
    stop: () => {
      gain.gain.setTargetAtTime(0, c.currentTime, 0.04);
      src.stop(c.currentTime + 0.3);
    },
  };
};
