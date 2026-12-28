"use client";

// 테이프 — 칼을 밀어 끝까지 가르면 상자가 열린다. 누르기만 해도 저절로 갈리고, 휴대폰을 칼처럼 그어 뜯을 수도 있다.

import { type KeyboardEvent, type PointerEvent, type Ref, useEffect, useRef, useState } from "react";
import { Cutter, PhoneBlade } from "./Marks";
import s from "./parcel.module.css";

const DONE = 0.86;

interface TapeProps {
  ref: Ref<HTMLDivElement>;
  /** 다른 상자를 가져오는 동안에는 뜯지 않는다 */
  still: boolean;
  onCut: () => void;
  /** 휴대폰을 칼로 */
  onPhone: () => void;
  onPhoneNear: () => void;
}

export const Tape = ({ ref, still, onCut, onPhone, onPhoneNear }: TapeProps) => {
  const track = useRef<HTMLDivElement>(null);
  const knife = useRef<HTMLButtonElement>(null);
  const cut = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const phone = useRef<HTMLButtonElement>(null);
  const at = useRef({ x: 0, from: 0, start: 0, id: -1, moved: false, raf: 0, done: false });
  const [busy, setBusy] = useState(false);

  const room = () => (track.current?.clientWidth ?? 0) - (knife.current?.offsetWidth ?? 0);
  const draw = (x: number) => {
    const max = room();
    const k = Math.max(0, Math.min(max, x));
    at.current.x = k;
    if (knife.current) knife.current.style.transform = `translateX(${k}px)`;
    if (cut.current) cut.current.style.width = `${k + (knife.current?.offsetWidth ?? 0) * 0.86}px`;
    const clear = Math.max(0, 1 - (k / Math.max(1, max)) * 2.4);
    if (word.current) word.current.style.opacity = String(clear);
    if (phone.current) {
      phone.current.style.opacity = String(clear);
      phone.current.style.visibility = clear > 0 ? "" : "hidden";
    }
    return k / Math.max(1, max);
  };

  const finish = () => {
    const a = at.current;
    if (a.done) return;
    a.done = true;
    setBusy(true);
    try {
      navigator.vibrate?.([10, 30, 18]);
    } catch {
      // 진동을 막아 둔 기기
    }
    onCut();
  };

  /** 남은 길이를 저절로 가른다 */
  const run = () => {
    const a = at.current;
    if (a.done) return;
    cancelAnimationFrame(a.raf);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
    const from = a.x;
    const max = room();
    const ms = 140 + 420 * (1 - from / Math.max(1, max));
    const start = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      draw(from + (max - from) * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2));
      if (k < 1) a.raf = requestAnimationFrame(step);
      else finish();
    };
    a.raf = requestAnimationFrame(step);
  };

  useEffect(() => {
    const a = at.current;
    return () => cancelAnimationFrame(a.raf);
  }, []);

  const down = (e: PointerEvent) => {
    const a = at.current;
    if (a.done || e.button !== 0) return;
    cancelAnimationFrame(a.raf);
    a.id = e.pointerId;
    a.from = a.x;
    a.start = e.clientX;
    a.moved = false;
    knife.current?.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const a = at.current;
    if (a.id !== e.pointerId || a.done) return;
    const dx = e.clientX - a.start;
    if (Math.abs(dx) > 4) a.moved = true;
    if (a.moved) draw(a.from + dx);
  };
  const up = (e: PointerEvent) => {
    const a = at.current;
    if (a.id !== e.pointerId) return;
    a.id = -1;
    // 가른 테이프는 다시 붙지 않는다 — 놓은 자리에 그대로 둔다
    if (a.moved && a.x / Math.max(1, room()) >= DONE) run();
  };
  const click = () => {
    if (!at.current.moved) run();
    at.current.moved = false;
  };
  const key = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    if (draw(at.current.x + (e.key === "ArrowRight" ? 1 : -1) * room() * 0.2) >= DONE) run();
  };

  return (
    <div ref={ref} className={s.tape} data-tape inert={still}>
      <div className={s.tapeFilm} aria-hidden="true" />
      <div ref={cut} className={s.tapeCut} aria-hidden="true" />
      <div ref={track} className={s.tapeTrack}>
        <span ref={word} className={s.tapeWord} aria-hidden="true">
          밀어서 뜯기
        </span>
        <button
          ref={knife}
          type="button"
          className={s.knife}
          disabled={busy}
          aria-label="상자 뜯기"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onClick={click}
          onKeyDown={key}
        >
          <Cutter />
        </button>
        <button ref={phone} type="button" className={s.byPhone} disabled={busy} aria-haspopup="dialog" onClick={onPhone} onPointerEnter={onPhoneNear}>
          <PhoneBlade />
          <span>
            휴대폰으로 <i>긋기</i>
          </span>
        </button>
      </div>
    </div>
  );
};
