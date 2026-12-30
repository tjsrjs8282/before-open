"use client";

// 이 서버에서 자료 한 벌을 받아 둔다. 물건 목록도, 상자에 붙은 말도 여기로만 받는다.
// 늦으면 늦는다고, 안 오면 안 온다고 말할 수 있게 상태를 넷으로 나눈다. 말은 lib/trouble.ts 에 있다.

import { useCallback, useEffect, useState } from "react";
import { GIVE_UP_MS, SLOW_MS } from "@/lib/trouble";

export type Load<T> = { state: "loading" | "slow" | "error" } | { state: "ready"; file: T };

/** 한 번 받은 것은 화면을 옮겨도 다시 받지 않는다 */
const kept = new Map<string, unknown>();

/** path 가 없으면 받지 않는다. 돌려주는 두 번째 것을 부르면 다시 받는다 */
export const useFile = <T,>(path: string | null): [Load<T>, () => void] => {
  const [got, setGot] = useState<{ path: string; load: Load<T> } | null>(null);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    if (!path || kept.has(path)) return;
    let left = false;
    const say = (load: Load<T>) => {
      // 화면을 떠나서 그만둔 것은 실패가 아니다
      if (!left) setGot({ path, load });
    };
    const stop = new AbortController();
    const slow = setTimeout(() => say({ state: "slow" }), SLOW_MS);
    const over = setTimeout(() => stop.abort(), GIVE_UP_MS);
    const clear = () => {
      clearTimeout(slow);
      clearTimeout(over);
    };
    fetch(path, { signal: stop.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<T>;
      })
      .then((file) => {
        kept.set(path, file);
        say({ state: "ready", file });
      })
      .catch(() => say({ state: "error" }))
      .finally(clear);
    return () => {
      left = true;
      stop.abort();
      clear();
    };
  }, [path, turn]);

  const again = useCallback(() => {
    setGot(null);
    setTurn((n) => n + 1);
  }, []);

  // 끊겼던 인터넷이 돌아오면 누르지 않아도 다시 받는다
  useEffect(() => {
    const back = () => {
      if (path && !kept.has(path)) again();
    };
    window.addEventListener("online", back);
    return () => window.removeEventListener("online", back);
  }, [path, again]);

  if (path && kept.has(path)) return [{ state: "ready", file: kept.get(path) as T }, again];
  return [got && got.path === path ? got.load : { state: "loading" }, again];
};
