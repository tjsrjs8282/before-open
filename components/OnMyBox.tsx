"use client";

// 문 앞 배송 사진에 스티커를 붙인다. 사진은 이 기기에서만 다루고, 새로 그려서 저장하니 찍은 곳 같은 정보가 따라가지 않는다.

import { type KeyboardEvent, type PointerEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { BIG } from "@/lib/big";
import type { Seen } from "@/lib/daman/box";
import { TOPICS } from "@/lib/daman/topics";
import type { Day } from "@/lib/dates";
import { LOOKS } from "@/lib/looks";
import type { Pt } from "@/lib/peel";
import { cornerOf, dragCorner, holds, keep, pinch, type Spot } from "@/lib/place";
import { TROUBLE } from "@/lib/trouble";
import { sourceText } from "@/lib/words";
import { useCanSend } from "./browser";
import { TopicMark } from "./Marks";
import s from "./photo.module.css";
import { blankPhoto, lightOf, paintDue, paintSticker, readPhoto, readyFonts, scene, type Sheet } from "./paint";

export interface PhotoProps {
  /** 제품 이름 */
  name: string;
  stickers: { seen: Seen; band: string }[];
  deadline: Day | null;
  onClose: () => void;
}

interface Put {
  id: string;
  spot: Spot;
}
const DUE = "due";

/** 보기 사진(public/door.webp)에 놓인 상자의 윗면에 맞춘 자리 — 스티커 · 날짜 딱지 */
const DOOR: readonly Spot[] = [
  { x: 0.425, y: 0.553, size: 0.39, turn: 0.2 },
  { x: 0.625, y: 0.852, size: 0.35, turn: 0.25 },
];
const DOOR_DUE: Spot = { x: 0.28, y: 0.822, size: 0.27, turn: 0.21 };
/** 고른 사진에서는 한가운데부터 */
const placeOn = (tall: number): { stickers: Spot[]; due: Spot } => ({
  stickers: [
    { x: 0.46, y: tall * 0.42, size: 0.5, turn: -0.06 },
    { x: 0.58, y: tall * 0.6, size: 0.42, turn: 0.07 },
  ],
  due: { x: 0.34, y: tall * 0.7, size: 0.32, turn: -0.04 },
});

type Grip = { how: "move" | "corner" | "tap"; id: string; from: Pt; spot: Spot } | { how: "pinch"; id: string; from: [Pt, Pt]; spot: Spot };

export const OnMyBox = ({ name, stickers, deadline, onClose }: PhotoProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tray = useRef<HTMLUListElement>(null);
  const title = useId();
  const canSend = useCanSend();

  const [photo, setPhoto] = useState<{ sheet: HTMLCanvasElement; own: boolean } | null>(null);
  const [sheets, setSheets] = useState<ReadonlyMap<string, Sheet>>(new Map());
  const [put, setPut] = useState<Put[]>(() => [
    ...(deadline ? [{ id: DUE, spot: DOOR_DUE }] : []),
    ...stickers.slice(0, DOOR.length).map((x, i) => ({ id: x.seen.daman.id, spot: DOOR[i]! })).reverse(),
  ]);
  const [pick, setPick] = useState<string | null>(stickers[0]?.seen.daman.id ?? (deadline ? DUE : null));
  const [width, setWidth] = useState(0);
  const [told, setTold] = useState("");
  const light = useMemo(() => (photo ? lightOf(photo.sheet) : null), [photo]);
  const tall = photo ? photo.sheet.height / photo.sheet.width : 1.25;

  useEffect(() => {
    // 떼어 낼 때 close() 를 부르지 않는다 — 닫힘 알림이 늦게 와서 막 연 창까지 닫는다
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  // 보기 사진과 스티커 그림은 창을 열 때 한 번
  const first = useRef({ stickers, deadline });
  useEffect(() => {
    let left = false;
    const { stickers, deadline } = first.current;
    readPhoto("/door.webp")
      .catch(blankPhoto)
      .then((sheet) => {
        if (!left) setPhoto((now) => now ?? { sheet, own: false });
      });
    void (async () => {
      await readyFonts(stickers.map((x) => `${x.band}${x.seen.daman.lead.quote}`).join(""));
      const made = new Map<string, Sheet>();
      if (deadline) made.set(DUE, paintDue(deadline));
      for (const [i, { seen, band }] of stickers.entries()) {
        const { id, lead, topic } = seen.daman;
        made.set(
          id,
          await paintSticker({
            look: LOOKS[i % LOOKS.length]!,
            band,
            quote: `“${lead.cut ? "… " : ""}${lead.quote}”`,
            source: sourceText(lead.ai, lead.week),
            label: TOPICS[topic].label,
            mark: tray.current?.querySelector<SVGElement>(`[data-id="${CSS.escape(id)}"] svg`) ?? null,
          }),
        );
      }
      if (!left) setSheets(made);
    })();
    return () => {
      left = true;
    };
  }, []);

  // 사진을 칸에 꽉 차게
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fit = () => setWidth(Math.max(120, Math.floor(Math.min(el.clientWidth, el.clientHeight / tall))));
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [tall]);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !photo || !light || !width) return;
    const dense = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [Math.round(width * dense), Math.round(width * tall * dense)];
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
    }
    scene(el.getContext("2d")!, w, { photo: photo.sheet, light, put, sheets, pick });
  }, [photo, light, put, sheets, pick, width, tall]);

  const spotOf = (id: string | null) => put.find((p) => p.id === id)?.spot;
  const ratioOf = (id: string) => sheets.get(id)?.ratio ?? 0.65;
  const move = (id: string, to: Spot) => setPut((now) => now.map((p) => (p.id === id ? { id, spot: keep(to, tall) } : p)));
  const lift = (id: string) => {
    setPick(id);
    setPut((now) => [...now.filter((p) => p.id !== id), ...now.filter((p) => p.id === id)]);
  };
  const toggle = (id: string) => {
    setTold("");
    if (spotOf(id)) {
      setPut((now) => now.filter((p) => p.id !== id));
      setPick((now) => (now === id ? (put.filter((p) => p.id !== id).at(-1)?.id ?? null) : now));
      return;
    }
    // 겹쳐 놓이지 않게 조금씩 비켜서
    const step = (put.length % 4) * 0.05;
    setPut((now) => [...now, { id, spot: keep({ x: 0.42 + step, y: tall * 0.5 + step, size: id === DUE ? 0.3 : 0.42, turn: photo?.own ? 0 : 0.2 }, tall) }]);
    setPick(id);
  };

  // 손가락 — 하나면 옮기거나 모서리를 끌고, 둘이면 돌리고 키운다
  const fingers = useRef(new Map<number, Pt>());
  const grip = useRef<Grip | null>(null);
  const at = (e: PointerEvent): Pt => {
    const r = canvas.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width];
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, at(e));
    const all = [...fingers.current.values()];
    if (all.length === 2 && grip.current) {
      const spot = spotOf(grip.current.id);
      if (spot) grip.current = { how: "pinch", id: grip.current.id, from: [all[0]!, all[1]!], spot };
      return;
    }
    if (all.length > 1) return;
    const p = all[0]!;
    const mine = spotOf(pick);
    if (pick && mine) {
      const [cx, cy] = cornerOf(mine, ratioOf(pick));
      if (Math.hypot(cx - p[0], cy - p[1]) * width < 26) {
        grip.current = { how: "corner", id: pick, from: p, spot: mine };
        return;
      }
    }
    const hit = [...put].reverse().find((x) => holds(x.spot, ratioOf(x.id), p));
    if (hit) {
      lift(hit.id);
      grip.current = { how: "move", id: hit.id, from: p, spot: hit.spot };
    } else if (pick && mine) grip.current = { how: "tap", id: pick, from: p, spot: mine };
  };
  const drag = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!fingers.current.has(e.pointerId)) return;
    fingers.current.set(e.pointerId, at(e));
    const g = grip.current;
    const all = [...fingers.current.values()];
    if (!g) return;
    if (g.how === "pinch") {
      if (all.length >= 2) move(g.id, pinch(g.spot, g.from, [all[0]!, all[1]!]));
      return;
    }
    const p = all[0]!;
    if (g.how === "corner") move(g.id, dragCorner(g.spot, ratioOf(g.id), p));
    if (g.how === "move") move(g.id, { ...g.spot, x: g.spot.x + p[0] - g.from[0], y: g.spot.y + p[1] - g.from[1] });
  };
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = fingers.current.get(e.pointerId);
    fingers.current.delete(e.pointerId);
    const g = grip.current;
    if (!g || !p) return;
    // 빈 데를 누르면 고른 것이 그리로 간다 — 끌기 어려운 손도 옮길 수 있게
    if (g.how === "tap" && e.type === "pointerup" && Math.hypot(p[0] - g.from[0], p[1] - g.from[1]) < 0.03) move(g.id, { ...g.spot, x: p[0], y: p[1] });
    const rest = [...fingers.current.values()][0];
    const spot = spotOf(g.id);
    grip.current = rest && spot ? { how: "move", id: g.id, from: rest, spot } : null;
  };

  const change = (by: (now: Spot) => Spot) => {
    const spot = spotOf(pick);
    if (pick && spot) move(pick, by(spot));
  };
  const bigger = () => change((n) => ({ ...n, size: n.size * 1.12 }));
  const smaller = () => change((n) => ({ ...n, size: n.size / 1.12 }));
  const tilt = () => change((n) => ({ ...n, turn: n.turn + Math.PI / 12 }));
  const keys = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.05 : 0.015;
    const act: Record<string, () => void> = {
      ArrowLeft: () => change((n) => ({ ...n, x: n.x - step })),
      ArrowRight: () => change((n) => ({ ...n, x: n.x + step })),
      ArrowUp: () => change((n) => ({ ...n, y: n.y - step })),
      ArrowDown: () => change((n) => ({ ...n, y: n.y + step })),
      "+": bigger,
      "=": bigger,
      "-": smaller,
      r: tilt,
    };
    if (e.ctrlKey || e.metaKey || !act[e.key]) return;
    e.preventDefault();
    act[e.key]!();
  };

  const open = async (file: File | undefined) => {
    if (!file) return;
    setTold(TROUBLE.photoWait);
    try {
      const sheet = await readPhoto(file);
      const spots = placeOn(sheet.height / sheet.width);
      let n = 0;
      setPut((now) => [...now].reverse().map((p) => ({ id: p.id, spot: p.id === DUE ? spots.due : (spots.stickers[n++] ?? { ...p.spot, turn: 0 }) })).reverse());
      setPhoto({ sheet, own: true });
      setTold("");
    } catch {
      setTold(TROUBLE.badPhoto);
    }
  };

  const make = async (): Promise<File | null> => {
    if (!photo || !light) return null;
    const { width: w, height: h } = photo.sheet;
    const foot = Math.round(w * 0.075);
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h + foot;
    const ctx = out.getContext("2d")!;
    scene(ctx, w, { photo: photo.sheet, light, put, sheets, pick: null });
    signature(ctx, w, h, foot);
    const blob = await new Promise<Blob | null>((done) => out.toBlob(done, "image/jpeg", 0.9));
    return blob && new File([blob], `${name.replace(/[\\/:*?"<>|]+/g, " ")} 뜯기 전에.jpg`, { type: "image/jpeg" });
  };
  const save = async () => {
    const file = await make();
    if (!file) return setTold(TROUBLE.noPhoto);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    setTold("사진을 저장했습니다.");
  };
  const send = async () => {
    const file = await make();
    if (!file) return setTold(TROUBLE.noPhoto);
    try {
      await navigator.share({ files: [file], title: `${name}, 뜯기 전에`, text: `${name} 상자가 왔습니다. 뜯기 전에 붙은 말부터 읽어 주세요.` });
      setTold("");
    } catch (e) {
      // 보내기를 그만둔 것은 알리지 않는다
      if (!(e instanceof DOMException && e.name === "AbortError")) setTold(TROUBLE.noSend);
    }
  };

  /** 같은 갈래가 여러 장이면 번호를 붙인다 */
  const named = (at: number) => {
    const same = stickers.slice(0, at).filter((x) => x.seen.daman.topic === stickers[at]!.seen.daman.topic).length;
    return `${TOPICS[stickers[at]!.seen.daman.topic].label}${same > 0 ? ` ${same + 1}` : ""}`;
  };
  const chips = [
    ...stickers.map(({ seen }, i) => ({ id: seen.daman.id, label: named(i), full: seen.daman.lead.quote, mark: <TopicMark topic={seen.daman.topic} /> })),
    ...(deadline ? [{ id: DUE, label: "반품 날짜", full: "반품할 수 있는 마지막 날", mark: null }] : []),
  ];
  const picked = chips.find((c) => c.id === pick);

  return (
    <dialog
      ref={dialog}
      className={s.full}
      aria-labelledby={title}
      onClose={onClose}
      onPaste={(e) => void open([...e.clipboardData.files].find((f) => f.type.startsWith("image/")))}
    >
      <div className={s.room}>
        <header className={s.top}>
          <h2 id={title}>내 상자에 붙이기</h2>
          <button type="button" onClick={onClose}>
            닫기
          </button>
        </header>
        <div ref={stage} className={s.stage}>
          <div
            className={s.photo}
            style={{ width, height: width * tall }}
            tabIndex={0}
            role="group"
            aria-label={`${photo?.own ? "고른 사진" : "문 앞에 놓인 상자 그림"}에 스티커 ${put.length}장. ${picked ? `고른 것은 ${picked.label}. ` : ""}화살표로 옮기고, 더하기와 빼기로 크기를, R로 기울기를 바꿉니다.`}
            onKeyDown={keys}
          >
            <canvas
              ref={canvas}
              onPointerDown={down}
              onPointerMove={drag}
              onPointerUp={up}
              onPointerCancel={up}
              onWheel={(e) => (e.deltaY < 0 ? bigger() : smaller())}
            />
          </div>
        </div>
        <div className={s.desk}>
          <p className={s.hint}>
            {photo?.own ? "끌어서 옮기고, 모서리를 잡아 돌리고 키우세요. 송장의 주소와 전화번호는 스티커로 가리세요." : "문 앞 배송 사진을 고르면 그 상자에 붙습니다. 집에 먼저 보내 두면 뜯는 사람이 먼저 읽습니다."}
          </p>
          <ul ref={tray} className={s.tray} aria-label="붙일 것">
            {chips.map((c) => (
              <li key={c.id}>
                <button type="button" data-id={c.id} aria-pressed={spotOf(c.id) !== undefined} aria-label={`${c.label}, ${c.full}`} onClick={() => toggle(c.id)}>
                  {c.mark}
                  {c.label}
                </button>
              </li>
            ))}
          </ul>
          <p className={s.turns}>
            <button type="button" disabled={!picked} onClick={smaller}>
              작게
            </button>
            <button type="button" disabled={!picked} onClick={bigger}>
              크게
            </button>
            <button type="button" disabled={!picked} onClick={tilt}>
              기울이기
            </button>
          </p>
          <p className={s.go}>
            <label data-main={!photo?.own || undefined}>
              <input type="file" accept="image/*" onChange={(e) => void open(e.target.files?.[0])} />
              {photo?.own ? "다른 사진" : "내 사진 고르기"}
            </label>
            <button type="button" data-main={(photo?.own && !canSend) || undefined} onClick={save}>
              저장
            </button>
            {canSend && (
              <button type="button" data-main={photo?.own || undefined} onClick={send}>
                보내기
              </button>
            )}
          </p>
          <p className={s.told} role="status">
            {told || (sheets.size === 0 && chips.length > 0 ? TROUBLE.toolWait : "사진은 이 기기에서만 다룹니다. 찍은 곳 같은 정보는 빼고 저장합니다.")}
          </p>
        </div>
      </div>
    </dialog>
  );
};

/** 사진 밑에 붙는 꼬리표 — 누가 만든 말인지, 어디서 온 말인지 */
const signature = (ctx: CanvasRenderingContext2D, w: number, top: number, h: number) => {
  const css = getComputedStyle(document.documentElement);
  ctx.fillStyle = "#17130f";
  ctx.fillRect(0, top, w, h);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffce1b";
  ctx.font = `${h * 0.56}px ${css.getPropertyValue("--font-big")}`;
  ctx.fillText(BIG.name, h * 0.36, top + h * 0.53);
  ctx.textAlign = "right";
  ctx.fillStyle = "#fbfaf5";
  ctx.font = `800 ${h * 0.34}px ${css.getPropertyValue("--font-body")}`;
  ctx.fillText(`${window.location.host} · 출처: GenRank.com`, w - h * 0.36, top + h * 0.54);
};
