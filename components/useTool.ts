"use client";

// 누를 때만 받는 화면 조각. 받는 중인 것과 받지 못한 것을 말로 알리려고 next/dynamic 대신 손으로 부른다.

import { type ComponentType, useState } from "react";

type State<P> = { state: "idle" | "wait" | "fail" } | { state: "open"; Tool: ComponentType<P> };

export const useTool = <P,>(load: () => Promise<ComponentType<P>>) => {
  const [tool, setTool] = useState<State<P>>({ state: "idle" });
  return {
    tool,
    /** 손이 닿을 때 미리 받아 둔다 — 못 받아도 누를 때 다시 해 본다 */
    warm: () => void load().catch(() => {}),
    open: () => {
      setTool({ state: "wait" });
      load().then(
        (Tool) => setTool({ state: "open", Tool }),
        () => setTool({ state: "fail" }),
      );
    },
    close: () => setTool({ state: "idle" }),
  };
};
