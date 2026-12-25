"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import type { AiId } from "@/lib/daman/ai";
import type { Quiet, Seen } from "@/lib/daman/box";
import { type Day, monthDay } from "@/lib/dates";
import { TOPICS } from "@/lib/daman/topics";
import { BIG } from "@/lib/big";
import type { Shape } from "@/lib/peel";
import { genrank } from "@/lib/site";
import { bandText, isBlank, pickedText, sourceText } from "@/lib/words";
import { OutLink, TopicMark } from "./Marks";
import { createPeeler, type Peeler } from "./peeler";
import s from "./sticker.module.css";

export interface Look {
  tone: "yellow" | "white" | "orange" | "black" | "red";
  shape: Shape;
  tilt: number;
}

/** 붙는 차례대로 돌려 쓴다 — 저마다 다른 데서 떼어 온 것처럼 */
export const LOOKS: readonly Look[] = [
  { tone: "yellow", shape: "round", tilt: -2.2 },
  { tone: "white", shape: "cut", tilt: 1.7 },
  { tone: "orange", shape: "pinked", tilt: -1.1 },
  { tone: "black", shape: "ticket", tilt: 2.4 },
  { tone: "red", shape: "pill", tilt: -2.8 },
];

const sizeOf = (n: number): string => (n <= 30 ? "xl" : n <= 52 ? "l" : n <= 82 ? "m" : n <= 118 ? "s" : "xs");

interface PaperProps {
  id: string;
  /** 떼기 단추가 읽어 줄 이름 */
  name: string;
  look: Look;
  /** 지금 뗄 수 있는 장인가 */
  live: boolean;
  /** 처음 한 번 모서리를 들썩일까 */
  nudge: boolean;
  onOff: () => void;
}

/** 떼어 낼 수 있는 종이 한 장. 무엇이 적혀 있는지는 모른다 */
const Paper = ({ id, name, look, live, nudge, onOff, children }: PaperProps & { children: ReactNode }) => {
  const host = useRef<HTMLElement>(null);
  const cast = useRef<HTMLElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLElement>(null);
  const shine = useRef<HTMLElement>(null);
  const peeler = useRef<Peeler | null>(null);
  const done = useRef(onOff);
  const { shape, tilt } = look;

  useEffect(() => {
    done.current = onOff;
  });
  useEffect(() => {
    if (!host.current || !cast.current || !front.current || !back.current || !shade.current || !shine.current) return;
    const made = createPeeler({ host: host.current, cast: cast.current, front: front.current, back: back.current, shade: shade.current, shine: shine.current }, shape, tilt, () => done.current());
    peeler.current = made;
    return () => {
      made.stop();
      peeler.current = null;
    };
  }, [shape, tilt]);
  useEffect(() => {
    peeler.current?.turn(live, nudge);
  }, [live, nudge, shape, tilt]);

  return (
    <article
      ref={host}
      className={s.sticker}
      data-tone={look.tone}
      data-shape={shape}
      data-live={live}
      data-sticker={id}
      style={{ "--tilt": `${tilt}deg` } as CSSProperties}
      onPointerDown={(e) => peeler.current?.down(e)}
      onPointerMove={(e) => peeler.current?.move(e)}
      onPointerUp={(e) => peeler.current?.up(e)}
      onPointerCancel={(e) => peeler.current?.cancel(e)}
    >
      <i ref={cast} className={s.cast} />
      <div ref={front} className={s.front}>
        {children}
        <i ref={shade} className={s.shade} />
      </div>
      <div className={s.lift}>
        <div ref={back} className={s.back}>
          <i ref={shine} className={s.shine} />
        </div>
      </div>
      <button type="button" className={s.corner} onClick={() => peeler.current?.off()} disabled={!live} aria-label={`${name} 스티커 떼기`} />
    </article>
  );
};

interface Props extends Omit<PaperProps, "id" | "name"> {
  seen: Seen;
  ai: AiId | null;
  picked: number;
  /** 띠에 적을 말 — 없으면 물어본 AI 가 이 말을 했는지 적는다 */
  band?: string;
  /** 상자를 뜯은 뒤에 새로 나온 말인가 */
  isNew: boolean;
}

/** AI 가 한 말 한 장 */
export const Sticker = ({ seen, ai, picked, band, isNew, ...paper }: Props) => {
  const { id, lead, topic } = seen.daman;
  return (
    <Paper id={id} name={TOPICS[topic].label} {...paper}>
      <p className={s.band}>{band ?? bandText(seen, ai, picked)}</p>
      <div className={s.head}>
        <b className={s.but}>{BIG.but}</b>
        {isNew && <em className={s.new}>새로 나온 말</em>}
        <span className={s.mark}>
          <TopicMark topic={topic} />
          <small>{TOPICS[topic].label}</small>
        </span>
      </div>
      <blockquote className={s.quote} data-size={sizeOf(lead.quote.length)} cite={genrank.question(lead.q)}>
        “{lead.cut ? "… " : ""}
        {lead.quote}”
      </blockquote>
      <p className={s.source}>
        {sourceText(lead.ai, lead.week)}
        <a href={genrank.question(lead.q)} target="_blank" rel="noopener" tabIndex={paper.live ? undefined : -1} aria-label="GenRank.com의 그 질문에서 원문 보기">
          원문
          <OutLink />
        </a>
      </p>
    </Paper>
  );
};

/** 여럿이 권했는데 '다만'이 없는 제품에 붙는 빈칸 */
export const BlankSticker = ({ quiet, week, source, ...paper }: Omit<PaperProps, "id" | "name"> & { quiet: Quiet; week: Day; source: string }) => (
  <Paper id="blank" name="빈" {...paper}>
    <p className={s.band}>{isBlank(quiet) ? `${pickedText(quiet)} 권하면서 비워 둔 칸` : `${pickedText(quiet)} 권했지만 또렷한 말이 없는 칸`}</p>
    <div className={s.head}>
      <b className={s.but}>{BIG.but}</b>
    </div>
    <div className={s.blank}>
      <i />
      <i />
      <p>
        {isBlank(quiet) ? "아무도 적지 않았습니다." : quiet.silent > 0 ? `적어도 ${quiet.silent}번은 한마디도 없었습니다.` : "또렷하게 적은 답을 찾지 못했습니다."}
        <br />흠이 없다는 뜻은 아닙니다.
      </p>
    </div>
    <p className={s.source}>
      {monthDay(week)}까지 잰 답
      <a href={source} target="_blank" rel="noopener" tabIndex={paper.live ? undefined : -1} aria-label="GenRank.com의 이 제품 화면에서 원문 보기">
        원문
        <OutLink />
      </a>
    </p>
  </Paper>
);
