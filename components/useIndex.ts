"use client";

// 물건 목록(/data/index.json)을 한 번 받아 둔다.
// 늦으면 늦는다고, 안 오면 안 온다고 말할 수 있게 상태를 넷으로 나눈다. 말은 lib/trouble.ts 에 있다.

import { useCallback, useEffect, useState } from "react";
import type { IndexFile } from "@/lib/index-file";
import { GIVE_UP_MS, SLOW_MS } from "@/lib/trouble";

export type Load = { state: "loading" | "slow" | "error" } | { state: "ready"; file: IndexFile };

let kept: IndexFile | null = null;

export const useIndex = (): [Load, () => void] => {
  const [load, setLoad] = useState<Load>(kept ? { state: "ready", file: kept } : { state: "loading" });
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    if (kept) return;
    let left = false;
    const stop = new AbortController();
    const slow = setTimeout(() => setLoad((l) => (l.state === "loading" ? { state: "slow" } : l)), SLOW_MS);
    const over = setTimeout(() => stop.abort(), GIVE_UP_MS);
    const clear = () => {
      clearTimeout(slow);
      clearTimeout(over);
    };
    fetch("/data/index.json", { signal: stop.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<IndexFile>;
      })
      .then((file) => {
        kept = file;
        if (!left) setLoad({ state: "ready", file });
      })
      .catch(() => {
        // 화면을 떠나서 그만둔 것은 실패가 아니다
        if (!left) setLoad({ state: "error" });
      })
      .finally(clear);
    return () => {
      left = true;
      stop.abort();
      clear();
    };
  }, [turn]);

  const again = useCallback(() => {
    setLoad({ state: "loading" });
    setTurn((n) => n + 1);
  }, []);

  // 끊겼던 인터넷이 돌아오면 누르지 않아도 다시 받는다
  useEffect(() => {
    const back = () => {
      if (!kept) again();
    };
    window.addEventListener("online", back);
    return () => window.removeEventListener("online", back);
  }, [again]);

  return [load, again];
};
