import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { TROUBLE } from "@/lib/trouble";

const weeks: string[] = [];
vi.mock("@/lib/store", () => ({ store: () => ({ boxes: new Map(), kinds: new Map(), facts: { weeks } }) }));

const { Fresh } = await import("@/components/Fresh");
const text = () => renderToStaticMarkup(createElement(Fresh)).replace(/<[^>]+>/g, "");

describe("이번 주에 새로 붙은 말이 한 장도 없을 때", () => {
  it("자리를 비우지 않고 없다고 말하고, 다음에 묻는 날을 적는다", () => {
    weeks.splice(0, weeks.length, "2026-12-27", "2026-12-20");
    expect(text()).toContain("12월 27일에 새로 붙은 ‘다만’은 없습니다");
    expect(text()).toContain(TROUBLE.noFresh);
    expect(text()).toContain("다음은 1월 3일(일)입니다.");
  });

  it("아직 잰 답이 없으면 아무 말도 하지 않는다", () => {
    weeks.splice(0, weeks.length);
    expect(text()).toBe("");
  });
});
