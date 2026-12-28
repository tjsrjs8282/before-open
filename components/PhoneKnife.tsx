"use client";

// 휴대폰을 칼로 쓴다. 화면 가득한 칼의 흰 단추를 누르고 있으면 칼날이 나오고, 누른 채 휴대폰을 그으면 그은 만큼 테이프가 갈린다.
// 누르고 있을 때만 셈하니, 상자로 가져가거나 내려놓다가 뜯기는 일이 없다.

import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import { BIG } from "@/lib/big";
import { addPush, again, NO_STROKE, settle, size, TAPE } from "@/lib/stroke";
import { TROUBLE } from "@/lib/trouble";
import { Blade } from "./Marks";
import { askMotion, listenMotion } from "./motion";
import s from "./phoneknife.module.css";
import { clicks, createRip, type Rip } from "./rip";

export interface PhoneKnifeProps {
  onCut: () => void;
  onClose: () => void;
}

type Step = "rest" | "hold" | "more" | "deaf" | "shut";

const SAY: Record<Step, string> = {
  rest: "흰 단추를 누르고 있으면 칼날이 나옵니다. 그대로 상자의 테이프 위를 그으세요.",
  hold: "그대로 테이프를 따라 그으세요.",
  more: "아직 덜 뜯겼습니다. 다시 누른 채 조금 더 그으세요.",
  deaf: TROUBLE.noMotion,
  shut: TROUBLE.motionShut,
};
/** 그을 수 없는 까닭이 있는가 */
const stuck = (step: Step) => step === "deaf" || step === "shut";

/** 테이프 한 줄을 가르는 동안 손에 걸리는 톱니의 수 */
const TEETH = 10;
/** 누르고 이만큼 지나도 움직인 값이 오지 않으면 알려 주지 않는 기기다 */
const DEAF_MS = 1_200;
/** 갈린 테이프가 벌어지는 것을 보여 주는 동안 */
const PART_MS = 260;

const buzz = (pattern: number | number[]) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // 진동을 막아 둔 기기
  }
};

interface Hand {
  hold: () => void;
  drop: () => void;
  /** 긋지 않고 마저 가른다 */
  finish: () => void;
  stop: () => void;
}

/** 긋는 동안은 React 를 거치지 않고 요소의 값만 바꾼다 */
const createHand = (host: HTMLElement, tell: { step: (step: Step) => void; cut: () => void }): Hand => {
  let held = false;
  let heard = false;
  let done = false;
  let teeth = 0;
  let stroke = NO_STROKE;
  let rip: Rip | null = null;
  let left = false;
  /** 움직임을 읽을 수 있는가. 아이폰이 물어보는 동안에는 아직 모른다 */
  let able: boolean | null = null;
  let unhear = () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;

  const show = () => host.style.setProperty("--cut", Math.min(1, stroke.length / TAPE).toFixed(3));
  const hush = () => {
    rip?.stop();
    rip = null;
  };
  const finish = () => {
    if (done) return;
    done = true;
    held = false;
    hush();
    stroke = { ...stroke, length: TAPE };
    show();
    host.dataset.done = "";
    buzz([14, 40, 26]);
    clearTimeout(timer);
    timer = setTimeout(tell.cut, PART_MS);
  };

  void askMotion().then((said) => {
    if (left) return;
    able = said === "yes";
    if (!able) return tell.step(said === "no" ? "shut" : "deaf");
    unhear = listenMotion((push, seconds) => {
      heard = true;
      if (done) return;
      if (!held) {
        stroke = settle(stroke, push, seconds);
        return;
      }
      const was = stroke.length;
      stroke = addPush(stroke, push, seconds);
      rip?.pull(stroke.length > was ? size(stroke.speed) : 0);
      const now = Math.floor((stroke.length / TAPE) * TEETH);
      if (now > teeth) buzz(9);
      teeth = now;
      show();
      if (stroke.length >= TAPE) finish();
    });
  });

  return {
    hold: () => {
      if (held || done) return;
      held = true;
      stroke = again(stroke);
      host.dataset.out = "";
      buzz([5, 45, 5, 45, 5]);
      clicks(3);
      rip = createRip();
      // 그을 수 없는 까닭을 이미 말했으면 그대로 둔다
      if (able === false) return;
      tell.step("hold");
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!heard && able) tell.step("deaf");
      }, DEAF_MS);
    },
    drop: () => {
      if (!held || done) return;
      held = false;
      hush();
      delete host.dataset.out;
      if (heard) tell.step(teeth > 0 ? "more" : "rest");
    },
    finish,
    stop: () => {
      left = true;
      hush();
      unhear();
      clearTimeout(timer);
    },
  };
};

export const PhoneKnife = ({ onCut, onClose }: PhoneKnifeProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const hand = useRef<Hand | null>(null);
  const title = useId();
  const [step, setStep] = useState<Step>("rest");
  const cut = useRef(onCut);
  useEffect(() => {
    cut.current = onCut;
  }, [onCut]);

  useEffect(() => {
    // 떼어 낼 때 close() 를 부르지 않는다 — 닫힘 알림이 늦게 와서 막 연 창까지 닫는다
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    const now = createHand(host.current!, { step: setStep, cut: () => cut.current() });
    hand.current = now;
    return () => now.stop();
  }, []);

  return (
    <dialog ref={dialog} className={s.knife} aria-labelledby={title} onClose={onClose} onContextMenu={(e) => e.preventDefault()}>
      <div ref={host} className={s.hand} data-step={step}>
        <div className={s.box} aria-hidden="true">
          <i className={s.tape} data-half="top" />
          <i className={s.tape} data-half="bottom" />
          <i className={s.slit} />
          <Blade className={s.blade} />
        </div>
        <div className={s.body}>
          <p className={s.rip} aria-hidden="true">
            {[...BIG.rip].map((letter, i) => (
              <b key={i} style={{ "--i": i } as CSSProperties}>
                {letter}
              </b>
            ))}
          </p>
          <div className={s.slot}>
            <button
              type="button"
              className={s.thumb}
              aria-label="누르고 있으면 칼날이 나오는 단추"
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                hand.current?.hold();
              }}
              onPointerUp={() => hand.current?.drop()}
              onPointerCancel={() => hand.current?.drop()}
              // 키보드와 읽어 주는 기기에서는 누르는 것만으로 가른다
              onClick={(e) => {
                if (e.detail === 0) hand.current?.finish();
              }}
            />
          </div>
          <div className={s.label}>
            <h2 id={title}>휴대폰이 칼입니다</h2>
            <div className={s.say}>
              <p role="status">{SAY[step]}</p>
              {/* 말이 길어지고 짧아져도 누르고 있는 단추가 밀리지 않게 자리를 잡아 둔다 */}
              {[SAY.rest, SAY.more].map((text) => (
                <p key={text} className={s.room} aria-hidden="true">
                  {text}
                </p>
              ))}
            </div>
            {!stuck(step) && <p>상자가 앞에 없으면 허공에 그어도 됩니다.</p>}
          </div>
          <div className={s.ends}>
            <button type="button" onClick={onClose}>
              닫기
            </button>
            <button type="button" data-main={stuck(step) || undefined} onClick={() => hand.current?.finish()}>
              긋지 않고 뜯기
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
};
