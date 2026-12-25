"use client";

// 상자 하나. 겉면(송장 · 스티커 · 테이프)과 속(법 · 마감 · 확인할 것 · 결정)이 한 화면 안에 있다.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOffline } from "next/offline";
import { type CSSProperties, useRef, useState, useTransition } from "react";
import { BIG } from "@/lib/big";
import { AI, type AiId, isAiId } from "@/lib/daman/ai";
import { type Box, type Daman, isNew, type Quiet, quietOf, type Saying, type Seen, viewFor } from "@/lib/daman/box";
import { type Day, daysBetween, isDay, isStale, monthDay, monthDayWeek } from "@/lib/dates";
import { returnDeadline } from "@/lib/law/deadline";
import { putSaved } from "@/lib/saved";
import { SLOW_MS, SOON_MS, TROUBLE } from "@/lib/trouble";
import { openBox, setSearch, shutBox, useLate, useMedia, useOpened, useSaved, useSearch, useToday, writeSaved } from "./browser";
import { openFlaps } from "./flaps";
import { Inside } from "./Inside";
import { ArrowDown, CareMarks } from "./Marks";
import { AiPicker, DayPicker, GoodsPicker } from "./Pickers";
import s from "./parcel.module.css";
import { BlankSticker, LOOKS, Sticker } from "./Sticker";
import { Tape } from "./Tape";

export interface ParcelProps {
  box: Box;
  /** 이 상자의 자료가 있는 GenRank.com 화면 */
  source: string;
  goods: { key: string; name: string };
  /** 제품에 붙은 말이 없을 때 대신 붙이는, 물건 모두에 대한 말 */
  common: Daman[];
  /** 이 물건 모두에 해당하는 확인할 것 */
  checks: Saying[];
  /** 처음에 골라 둘 AI */
  ai: AiId | null;
  /** 가장 새로 잰 주 */
  week: Day;
  barcode: { d: string; width: number };
  /** 첫 화면인가 — 제품 이름 대신 이 서비스가 하는 일을 제목으로 */
  home?: boolean;
}

/** 넓은 화면에서 스티커가 붙는 자리(칸의 가운데, %) — 장수마다 손으로 정했다 */
const SPOTS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[50, 48]],
  2: [[25, 38], [75, 60]],
  3: [[25, 27], [75, 34], [45, 76]],
  4: [[25, 25], [75, 28], [24.5, 74], [74.5, 77]],
  5: [[17, 25], [50.5, 22], [83.5, 31], [32, 75], [67, 78]],
  6: [[16.8, 24], [50, 21.5], [83.2, 26], [16.6, 74], [49.8, 72.500], [83, 77]],
};
const SPOTS_MAX = 6;

/** 겉면에 붙은 한 장 — AI 가 한 말이거나, 아무도 적지 않은 빈칸 */
type Label = { id: string; seen: Seen; quiet?: undefined } | { id: string; seen?: undefined; quiet: Quiet };

export const Parcel = ({ box, source, goods, common, checks, ai: first, week, barcode, home = false }: ParcelProps) => {
  const query = useSearch();
  const today = useToday();
  const saved = useSaved();
  const wide = useMedia("(min-width: 1180px)");
  const lid = useRef<HTMLElement>(null);
  const seam = useRef<HTMLDivElement>(null);
  const inside = useRef<HTMLElement>(null);
  const [picker, setPicker] = useState<"goods" | "ai" | "day" | null>(null);
  const open = useOpened();
  const here = useRef(false);
  const [gone, setGone] = useState<{ of: string; ids: string[] }>({ of: "", ids: [] });

  // 다른 상자를 고르면 그 상자가 올 때까지 — 송장의 이름부터 바꾸고, 지금 붙은 스티커는 흐려 둔다
  const router = useRouter();
  const [moving, startMove] = useTransition();
  const [next, setNext] = useState("");
  const waiting = useLate(moving, SOON_MS);
  const slow = useLate(moving, SLOW_MS);
  const off = useOffline();
  const go = (path: string, name: string) => {
    setPicker(null);
    setNext(name);
    startMove(() => router.push(path));
  };

  const mine = saved?.find((b) => b.slug === box.slug);
  const askedAi = query.get("ai");
  const ai: AiId | null = askedAi === "none" ? null : isAiId(askedAi) ? askedAi : mine ? mine.ai : first;
  const askedDay = query.get("d");
  const day: Day | null = isDay(askedDay) ? askedDay : (mine?.day ?? today);

  // 앞서 뜯은 상자면 그 뒤에 새로 나온 말을 앞세운다
  const since = mine?.week ?? null;
  const own = box.damans.length > 0;
  const quiet = quietOf(box);
  // 물건 모두에 대한 말은 누구에게 물었든 같게 붙인다
  const view = own ? viewFor(box, ai, since) : viewFor({ ...box, picked: {}, damans: common }, null, since);
  const labels: Label[] = [...(quiet ? [{ id: "blank", quiet }] : []), ...view.stickers.map((seen) => ({ id: seen.daman.id, seen }))];
  const of = `${box.slug}/${ai}`;
  const peeled = gone.of === of ? gone.ids : [];
  const left = labels.filter((x) => !peeled.includes(x.id));
  const deadline = day ? returnDeadline(day) : null;
  const carry = `?${new URLSearchParams({ ...(ai ? { ai } : { ai: "none" }), ...(isDay(askedDay) ? { d: askedDay } : {}) })}`;

  const peel = (id: string) => setGone({ of, ids: [...peeled, id] });
  const putBack = () => setGone({ of, ids: peeled.slice(0, -1) });

  const cut = () => {
    const show = () => {
      here.current = true;
      openBox();
      window.scrollTo(0, 0);
      requestAnimationFrame(() => inside.current?.focus({ preventScroll: true }));
    };
    if (lid.current && seam.current) void openFlaps(lid.current, seam.current, show);
    else show();
    // 뜯은 상자는 저절로 '내 상자'에 — 다음 주에 새 말이 붙는지 보려고
    writeSaved((now) => putSaved(now, { slug: box.slug, name: box.name, ai, day, week, decided: now.find((b) => b.slug === box.slug)?.decided ?? null }));
  };

  const shut = () => {
    shutBox(here.current);
    here.current = false;
    window.scrollTo(0, 0);
  };

  const dayText = !day || !today ? "날짜 고르기" : day === today ? "오늘" : daysBetween(day, today) === 1 ? "어제" : monthDay(day);
  const Name = home ? "div" : "h1";
  const name = waiting ? next : box.name;

  return (
    <main id="main" className={s.world}>
      {/* 스크립트가 막힌 브라우저에서는 뜯을 수 없으니 속까지 펴서 보여 준다 */}
      <noscript>
        <style>{"[data-inside]{display:block!important}"}</style>
        <p className={s.stale}>{TROUBLE.noScript}</p>
      </noscript>
      <section ref={lid} className={s.lid} data-lid data-waiting={waiting || undefined} hidden={open} aria-label="상자 겉면">
        <header className={s.head}>
          {home ? <b className={s.word}>{BIG.name}</b> : <Link href="/" className={s.word}>{BIG.name}</Link>}
          <nav aria-label="다른 화면">
            <Link href="/k">물건 목록</Link>
            <Link href="/my">내 상자{saved && saved.length > 0 ? ` ${saved.length}` : ""}</Link>
          </nav>
        </header>

        {home ? (
          <h1 className={s.say}>
            AI한테 묻고 산 물건이 왔나요?
            <br />그 AI가 빼놓은 ‘다만’부터 떼세요.
          </h1>
        ) : (
          <p className={s.say}>
            AI한테 묻고 산 물건이 왔나요?
            <br />그 AI가 빼놓은 ‘다만’부터 떼세요.
          </p>
        )}

        <div className={s.bill}>
          <Name className={s.product}>
            <button type="button" onClick={() => setPicker("goods")} aria-haspopup="dialog">
              <span>품명</span>
              <b data-long={name.length > 24}>{name}</b>
              <ArrowDown />
            </button>
          </Name>
          <button type="button" className={s.asked} onClick={() => setPicker("ai")} aria-haspopup="dialog">
            <span>물어본 곳</span>
            <b>{ai ? AI[ai].name : askedAi === "none" || mine ? "모름" : "고르기"}</b>
            <ArrowDown />
          </button>
          <button type="button" className={s.received} onClick={() => setPicker("day")} aria-haspopup="dialog" disabled={!today}>
            <span>받은 날</span>
            <b>{dayText}</b>
            <ArrowDown />
          </button>
          <div className={s.foot}>
            <svg viewBox={`0 0 ${barcode.width} 24`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path d={barcode.d} fill="currentColor" />
            </svg>
            <p>
              <b>{deadline ? `반품은 ${monthDayWeek(deadline.day)}까지` : "반품은 받은 날부터 7일"}</b>
              <span>
                {monthDay(week)}에 잰 답 · <a href={source} target="_blank" rel="noopener">출처: GenRank.com</a>
              </span>
            </p>
          </div>
          {today && isStale(week, today) && (
            <p className={s.stale} role="status">
              {TROUBLE.stale(week)}
            </p>
          )}
          <div className={s.wait} role="status">
            {waiting && <p className={s.stale}>{off ? TROUBLE.offlineBox : slow ? TROUBLE.slow : TROUBLE.boxWait}</p>}
          </div>
        </div>

        <div className={s.board} inert={waiting}>
          <Stickers
            key={of}
            all={labels}
            left={left}
            ai={ai}
            picked={view.picked}
            band={own ? undefined : `어느 ${goods.name}에나 붙는 말`}
            since={since}
            week={week}
            source={source}
            wide={wide}
            fresh={peeled.length === 0}
            onPeel={peel}
          />
          <p className={s.count} aria-live="polite">
            {peeled.length > 0 && (
              <button type="button" onClick={putBack}>
                다시 붙이기
              </button>
            )}
            <span>
              {left.length === 0
                ? peeled.length === 0
                  ? "뜯고 나서 볼 것은 속에 있습니다"
                  : "다 뗐습니다"
                : own && ai && view.picked === 0 && peeled.length === 0
                  ? TROUBLE.noRecord(`${AI[ai].name}${AI[ai].josa}`)
                  : peeled.length === 0
                    ? `${left.length}장 붙어 있습니다. 모서리를 잡고 떼세요.`
                    : `${left.length}장 남았습니다`}
            </span>
          </p>
          <CareMarks className={s.marks} />
        </div>

        <Tape key={open ? "open" : "shut"} ref={seam} still={waiting} onCut={cut} />
      </section>

      <section ref={inside} className={s.inside} data-inside hidden={!open} tabIndex={-1} aria-label="상자 속">
        <Inside box={box} goods={goods} checks={checks} ai={ai} quiet={quiet} view={view} day={day} today={today} week={week} onShut={shut} onDay={() => setPicker("day")} />
      </section>

      {picker === "goods" && <GoodsPicker goods={goods.key} query={carry} onGo={go} onClose={() => setPicker(null)} />}
      {picker === "ai" && (
        <AiPicker
          box={box}
          ai={ai}
          onPick={(next) => {
            setSearch({ ai: next ?? "none" });
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      )}
      {picker === "day" && today && (
        <DayPicker
          day={day}
          today={today}
          onPick={(next) => {
            setSearch({ d: next });
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      )}
    </main>
  );
};

interface StickersProps {
  all: Label[];
  left: Label[];
  ai: AiId | null;
  picked: number;
  band: string | undefined;
  since: Day | null;
  week: Day;
  source: string;
  wide: boolean;
  fresh: boolean;
  onPeel: (id: string) => void;
}

const Stickers = ({ all, left, ai, picked, band, since, week, source, wide, fresh, onPeel }: StickersProps) => {
  const n = Math.min(all.length, SPOTS_MAX);
  const spots = SPOTS[n] ?? SPOTS[1]!;
  return (
    <div className={s.stack} data-n={n} data-left={left.length}>
      {all.map((label, at) => {
        if (left.includes(label)) return null;
        const spot = spots[at % n]!;
        return <i key={label.id} className={s.torn} data-cut={at % 3} style={{ "--x": `${spot[0]}%`, "--y": `${spot[1]}%`, "--tilt": `${LOOKS[at % LOOKS.length]!.tilt}deg` } as CSSProperties} />;
      })}
      {left.length === 0 && (
        <p className={s.done}>
          {all.length === 0 && ai && picked > 0 ? (
            <>
              <b>{BIG.clean}</b>
              <span>
                다른 곳이 한 말을 {AI[ai].name}도 모두 했습니다.
              </span>
            </>
          ) : (
            <>
              <b>{BIG.open}</b>
              <ArrowDown />
            </>
          )}
        </p>
      )}
      {left.map((label, i) => {
        const at = all.indexOf(label);
        // 자리보다 많으면 앞 장 밑에 겹쳐 붙는다
        const spot = spots[at % n]!;
        const covered = left.some((x, j) => j < i && all.indexOf(x) % n === at % n);
        const paper = { look: LOOKS[at % LOOKS.length]!, live: wide ? !covered : i === 0, nudge: fresh && i === 0, onOff: () => onPeel(label.id) };
        return (
          <div
            key={label.id}
            className={s.place}
            data-depth={Math.min(i, 3)}
            style={{ "--x": `${spot[0]}%`, "--y": `${spot[1]}%`, "--at": at, zIndex: all.length - i } as CSSProperties}
          >
            {label.quiet ? (
              <BlankSticker quiet={label.quiet} week={week} source={source} {...paper} />
            ) : (
              <Sticker seen={label.seen} ai={ai} picked={picked} band={band} isNew={isNew(label.seen.daman, since)} {...paper} />
            )}
          </div>
        );
      })}
    </div>
  );
};
