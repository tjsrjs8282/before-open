import { describe, expect, it } from "vitest";
import { barcodePath, code128 } from "@/lib/barcode";

/** 막대 폭을 여섯 개씩 끊어 도로 숫자로 읽는다 — 표에서 거꾸로 찾는다 */
const read = (widths: number[]): number[] => {
  const table = new Map<string, number>();
  for (let v = 0; v < 100; v++) table.set(code128(String(v).padStart(2, "0")).slice(6, 12).join(""), v);
  const codes: number[] = [];
  for (let at = 6; at + 13 < widths.length; at += 6) codes.push(table.get(widths.slice(at, at + 6).join("")) ?? -1);
  return codes;
};

describe("송장 바코드", () => {
  it("읽으면 잰 주가 나온다", () => {
    expect(read(code128("20261220"))).toEqual([20, 26, 12, 20]);
  });

  it("검사 숫자는 규격대로 셈한다", () => {
    // (105 + 20×1 + 26×2 + 12×3 + 20×4) mod 103 = 87
    expect(code128("20261220").slice(30, 36)).toEqual(code128("87").slice(6, 12));
  });

  it("시작 C 로 열고 멈춤으로 닫는다. 글자 하나는 열한 칸", () => {
    const w = code128("20261220");
    expect(w.slice(0, 6).join("")).toBe("211232");
    expect(w.slice(-7).join("")).toBe("2331112");
    expect(barcodePath("20261220", 24).width).toBe(11 * 6 + 13);
  });

  it("홀수 자리 · 글자는 받지 않는다", () => {
    expect(() => code128("123")).toThrow();
    expect(() => code128("12-4")).toThrow();
  });
});
