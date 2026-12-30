"use client";

// 브라우저에만 있는 것(주소 · 오늘 날짜 · 저장 칸 · 화면 폭)을 읽는 훅.
// 서버가 그린 첫 화면과 어긋나지 않게 모두 useSyncExternalStore 로 읽는다.

import { useEffect, useState, useSyncExternalStore } from "react";
import { type Mine, parseMine } from "@/lib/daman/mine";
import { type Day, todayInKorea } from "@/lib/dates";
import { KEY, parseSaved, type SavedBox } from "@/lib/saved";

const MOVED = "before-open:moved";
const SAVED = "before-open:saved";
const none = () => () => {};

const onMove = (tell: () => void) => {
  window.addEventListener("popstate", tell);
  window.addEventListener(MOVED, tell);
  return () => {
    window.removeEventListener("popstate", tell);
    window.removeEventListener(MOVED, tell);
  };
};

/** 주소의 물음표 뒤 — 고른 AI 와 받은 날은 주소에 적어 두어 새로 고쳐도 · 보내도 그대로다 */
export const useSearch = (): URLSearchParams => new URLSearchParams(useSyncExternalStore(onMove, () => window.location.search, () => ""));

export const setSearch = (change: Record<string, string>) => {
  const url = new URL(window.location.href);
  for (const [k, v] of Object.entries(change)) url.searchParams.set(k, v);
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(MOVED));
};

/** 상자를 열면 주소 끝에 #in 이 붙는다 — 휴대폰의 뒤로 가기가 이 화면을 떠나지 않고 상자를 닫게 */
const IN = "#in";
export const useOpened = (): boolean => useSyncExternalStore(onMove, () => window.location.hash === IN, () => false);
export const openBox = () => {
  if (window.location.hash === IN) return;
  window.history.pushState(null, "", `${window.location.pathname}${window.location.search}${IN}`);
  window.dispatchEvent(new Event(MOVED));
};
/** here: 이 화면에서 연 것인가 — 주소로 바로 들어왔으면 돌아갈 데가 없으니 글자만 뗀다 */
export const shutBox = (here: boolean) => {
  if (here) return window.history.back();
  window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  window.dispatchEvent(new Event(MOVED));
};

/** 오늘 — 서버가 그릴 때는 모른다(null) */
export const useToday = (): Day | null =>
  useSyncExternalStore(
    (tell) => {
      const timer = setInterval(tell, 60_000);
      return () => clearInterval(timer);
    },
    () => todayInKorea(),
    () => null,
  );

let raw: string | null = null;
let list: SavedBox[] = [];
const readSaved = (): SavedBox[] => {
  let next: string | null = null;
  try {
    next = window.localStorage.getItem(KEY);
  } catch {
    // 저장 칸을 막아 둔 브라우저 — 이번 화면에서만 기억한다
    return list;
  }
  if (next !== raw) {
    raw = next;
    list = parseSaved(next);
  }
  return list;
};

/** 서버가 그릴 때는 null — '아직 모름'과 '없음'을 가른다 */
export const useSaved = (): SavedBox[] | null =>
  useSyncExternalStore<SavedBox[] | null>(
    (tell) => {
      window.addEventListener("storage", tell);
      window.addEventListener(SAVED, tell);
      return () => {
        window.removeEventListener("storage", tell);
        window.removeEventListener(SAVED, tell);
      };
    },
    readSaved,
    () => null,
  );

export const writeSaved = (change: (now: readonly SavedBox[]) => SavedBox[]) => {
  const next = change(readSaved());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    list = next;
  }
  window.dispatchEvent(new Event(SAVED));
};

const ANSWER = "before-open:answer";
let given: { raw: string | null; mine: Mine | null } = { raw: null, mine: null };
const readGiven = (): Mine | null => {
  try {
    const next = window.sessionStorage.getItem(ANSWER);
    if (next !== given.raw) given = { raw: next, mine: parseMine(next) };
  } catch {
    // 저장 칸을 막아 둔 브라우저 — 이번 화면에서만 기억한다
  }
  return given.mine;
};
/** 붙여 넣은 답에서 읽은 것 — 이 탭을 닫으면 사라진다 */
export const useGiven = (): Mine | null =>
  useSyncExternalStore(
    (tell) => {
      window.addEventListener(SAVED, tell);
      return () => window.removeEventListener(SAVED, tell);
    },
    readGiven,
    () => null,
  );
export const writeGiven = (mine: Mine) => {
  const raw = JSON.stringify(mine);
  try {
    window.sessionStorage.setItem(ANSWER, raw);
  } catch {
    given = { raw: null, mine };
  }
  window.dispatchEvent(new Event(SAVED));
};

export const useMedia = (query: string): boolean =>
  useSyncExternalStore(
    (tell) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", tell);
      return () => m.removeEventListener("change", tell);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );

/** on 이 된 지 ms 가 지났나 — 금방 끝나는 일까지 알리지 않으려고. turn 이 바뀌면 처음부터 다시 잰다 */
export const useLate = (on: boolean, ms: number, turn = 0): boolean => {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setLate(true), ms);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [on, ms, turn]);
  return on && late;
};

export const useCanShare = (): boolean => useSyncExternalStore(none, () => typeof navigator.share === "function", () => false);

let sends: boolean | null = null;
/** 사진 파일도 보낼 수 있나 */
export const useCanSend = (): boolean =>
  useSyncExternalStore(
    none,
    () => (sends ??= typeof navigator.canShare === "function" && navigator.canShare({ files: [new File(["."], "a.jpg", { type: "image/jpeg" })] })),
    () => false,
  );
