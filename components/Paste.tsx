"use client";

// 받은 답을 붙여 넣는 종이. 글은 이 기기에서만 읽고, 그 글이 권한 물건마다 빠진 말을 센다.

import { useOffline } from "next/offline";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import type { Box } from "@/lib/daman/box";
import { type Mine, viewOfMine } from "@/lib/daman/mine";
import { readMine, SHORT } from "@/lib/daman/read-mine";
import type { Shelf } from "@/lib/index-file";
import { TROUBLE } from "@/lib/trouble";
import { sampleAnswer } from "@/lib/words";
import s from "./pickers.module.css";
import { Q } from "./Q";
import { Sheet } from "./Sheet";
import { useIndex } from "./useIndex";

export interface PasteProps {
  box: Box;
  onPick: (mine: Mine, slug: string, name: string) => void;
  onClose: () => void;
}

/** 그 물건의 상자에 붙은 말들 — 못 받으면 세지 않고 붙은 장수만 보여 준다 */
const useShelf = (goods: string | undefined): Shelf | null => {
  const [got, setGot] = useState<{ goods: string; shelf: Shelf } | null>(null);
  useEffect(() => {
    if (!goods) return;
    let left = false;
    fetch(`/data/box/${goods}`)
      .then((r) => (r.ok ? (r.json() as Promise<Shelf>) : Promise.reject(new Error(String(r.status)))))
      .then((shelf) => {
        if (!left) setGot({ goods, shelf });
      })
      .catch(() => {});
    return () => {
      left = true;
    };
  }, [goods]);
  return got && got.goods === goods ? got.shelf : null;
};

export const Paste = ({ box, onPick, onClose }: PasteProps) => {
  const [load, again] = useIndex();
  const off = useOffline();
  const [text, setText] = useState("");
  const [told, setTold] = useState("");
  const typed = useDeferredValue(text).trim();
  const file = load.state === "ready" ? load.file : null;
  const mine = useMemo(() => (file && typed.length >= SHORT ? readMine(typed, file, box.slug) : undefined), [file, typed, box.slug]);
  const inFile = new Map(file?.boxes.map((b) => [b.s, b]));
  const goods = mine ? inFile.get(mine.products[0]!.slug)?.g : undefined;
  const shelf = useShelf(goods);

  const paste = async () => {
    try {
      setText(await navigator.clipboard.readText());
      setTold("");
    } catch {
      setTold(TROUBLE.noPaste);
    }
  };

  const rows = (mine?.products ?? []).map((p) => {
    const damans = shelf?.find((b) => b.slug === p.slug)?.damans;
    return { ...p, all: inFile.get(p.slug)?.f.length ?? 0, left: mine && damans ? viewOfMine({ ...box, slug: p.slug, damans }, mine).stickers.length : null };
  });
  const missed = rows.reduce((n, r) => n + (r.left ?? 0), 0);

  return (
    <Sheet title="받은 답 넣어 보기" onClose={onClose}>
      <label className={s.answer}>
        AI가 준 답을 통째로 붙여 넣으세요. 그 답이 권한 물건마다 빠진 <Q>‘다만’만</Q> 남깁니다.
        <textarea value={text} rows={text ? 5 : 4} onChange={(e) => setText(e.target.value)} placeholder="여기에 붙여 넣기" />
      </label>
      <p className={s.actions}>
        <button type="button" data-quiet={text !== "" || undefined} onClick={paste}>
          붙여 넣기
        </button>
        {text ? (
          <button type="button" data-quiet onClick={() => setText("")}>
            지우기
          </button>
        ) : (
          <button type="button" data-quiet onClick={() => setText(sampleAnswer(box.name))}>
            받은 답이 없으면 보기 글로
          </button>
        )}
      </p>
      <p className={s.private}>글은 이 기기에서만 읽습니다. 어디로도 보내지 않고 적어 두지도 않습니다.</p>
      <div className={s.result} role="status">
        {told && <p>{told}</p>}
        {load.state === "error" ? (
          <p>
            {off ? TROUBLE.offlineList : TROUBLE.listFail}{" "}
            <button type="button" className={s.none} onClick={again}>
              {TROUBLE.listAgain}
            </button>
          </p>
        ) : !typed ? null : typed.length < SHORT ? (
          <p>{TROUBLE.shortAnswer}</p>
        ) : !file ? (
          <p>{off ? TROUBLE.offlineList : load.state === "slow" ? TROUBLE.slow : TROUBLE.listWait}</p>
        ) : !mine ? (
          <p>{TROUBLE.noProduct}</p>
        ) : (
          <>
            <h3>
              이 답이 권한 물건 {rows.length}개{shelf && missed > 0 && <>에서 빠진 <Q>‘다만’</Q> {missed}장</>}
            </h3>
            <p>{mine.back ? "반품 이야기는 있습니다." : "반품 이야기는 없습니다. 받은 날부터 7일 안에는 돌려보낼 수 있습니다."} 온 물건을 누르세요.</p>
          </>
        )}
      </div>
      {mine && (
        <ul className={s.products}>
          {rows.map((r) => (
            <li key={r.slug}>
              <button type="button" onClick={() => onPick(mine, r.slug, r.name)}>
                {r.name}
                <span>{r.all === 0 ? "빈 스티커" : r.left === null ? `${r.all}장` : r.left === 0 ? "빠진 말 없음" : `빠진 말 ${r.left}장`}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
};
