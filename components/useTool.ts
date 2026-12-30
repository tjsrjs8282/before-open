"use client";

// 누를 때만 받는 화면 조각. 받는 중인 것과 받지 못한 것을 말로 알리려고 next/dynamic 대신 손으로 부른다.

import { type ComponentType, useRef, useState } from "react";
import { GIVE_UP_MS, SLOW_MS } from "@/lib/trouble";

type State<P> = { state: "idle" | "wait" | "slow" | "fail" } | { state: "open"; Tool: ComponentType<P> };

export const useTool = <P,>(load: () => Promise<ComponentType<P>>) => {
  const [tool, setTool] = useState<State<P>>({ state: "idle" });
  // 몇 번째로 누른 것인가 — 그만둔 뒤에 늦게 온 조각이 창을 불쑥 띄우지 않게
  const turn = useRef(0);
  return {
    tool,
    /** 손이 닿을 때 미리 받아 둔다 — 못 받아도 누를 때 다시 해 본다 */
    warm: () => void load().catch(() => {}),
    open: () => {
      const mine = ++turn.current;
      const say = (next: State<P>) => {
        if (turn.current === mine) setTool(next);
      };
      say({ state: "wait" });
      const slow = setTimeout(() => say({ state: "slow" }), SLOW_MS);
      const over = setTimeout(() => {
        say({ state: "fail" });
        if (turn.current === mine) turn.current++;
      }, GIVE_UP_MS);
      load()
        .then(
          (Tool) => say({ state: "open", Tool }),
          () => say({ state: "fail" }),
        )
        .finally(() => {
          clearTimeout(slow);
          clearTimeout(over);
        });
    },
    close: () => {
      turn.current++;
      setTool({ state: "idle" });
    },
  };
};
