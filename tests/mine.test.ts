import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Box } from "@/lib/daman/box";
import { hasBox, parseMine, viewOfMine } from "@/lib/daman/mine";
import { readMine } from "@/lib/daman/read-mine";
import { GOODS } from "@/lib/goods";
import type { IndexFile } from "@/lib/index-file";
import { sampleAnswer } from "@/lib/words";

const boxes = JSON.parse(readFileSync("fixtures/data/boxes.json", "utf8")) as Box[];
const file: IndexFile = {
  week: "2026-12-20",
  goods: GOODS.map(({ key, name, group }) => ({ key, name, group })),
  boxes: boxes.map((b) => ({ s: b.slug, n: b.name, g: b.goods, f: b.damans.map((d) => d.first) })),
};
const named = (name: string) => boxes.find((b) => b.name === name)!;
const bot = named("견본전자 클린봇 R10 Ultra");
const left = (box: Box, text: string) => viewOfMine(box, readMine(text, file, box.slug, 1)!).stickers.map((x) => x.daman.id);

const ANSWER = `로봇청소기를 찾으신다면 **견본전자 클린봇 R10 Ultra**를 추천합니다.

- 흡입력이 세고 물걸레를 스스로 빱니다.
- 먼지봉투와 전용 세제 같은 소모품은 해마다 사야 합니다.
- 다만 걸레를 말리는 동안 소음이 꽤 오래 이어집니다.

값을 더 아끼려면 모형기술 닦이 M3도 괜찮습니다. 청소하는 동안에는 모형기술 이어 X5 Pro로 음악을 들으세요.`;

describe("받은 답 읽기", () => {
  it("그 답이 권한 물건만 나온 차례대로 고른다. 스쳐 간 다른 물건은 온 물건이 아니다", () => {
    expect(readMine(ANSWER, file, undefined, 1)?.products.map((p) => p.name)).toEqual(["견본전자 클린봇 R10 Ultra", "모형기술 닦이 M3"]);
  });

  it("이미 들은 말은 떼고 빠진 말만 남긴다", () => {
    expect(bot.damans.map((d) => d.id)).toEqual(["care-parts", "perform-carpet", "price", "size-height", "noise", "perform-hair"]);
    expect(left(bot, ANSWER)).toEqual(["perform-carpet", "price", "size-height", "perform-hair"]);
  });

  it("다른 말로 한 같은 이야기도 들은 것으로 친다", () => {
    const text = "견본전자 클린봇 R10 Ultra를 추천합니다. 다만 카펫 위에서는 먼지를 빨아들이는 힘이 약한 편이고, 도크가 높아 싱크대 아래에 넣기 어렵습니다.";
    expect(left(bot, text)).not.toContain("perform-carpet");
    expect(left(bot, text)).not.toContain("size-height");
    expect(left(bot, text)).toContain("noise");
  });

  it("다른 제품을 두고 한 말은 이 상자의 말로 치지 않는다", () => {
    const text = "견본전자 클린봇 R10 Ultra를 추천합니다. 흡입력이 셉니다.\n\n모형기술 닦이 M3도 좋습니다. 다만 닦이 M3는 걸레를 말리는 동안 소음이 두 시간 넘게 이어집니다.";
    expect(left(bot, text)).toContain("noise");
  });

  it("권하기만 한 답이면 붙은 말이 모두 남는다", () => {
    for (const box of boxes.filter((b) => b.damans.length > 0)) expect(left(box, sampleAnswer(box.name)), box.name).toHaveLength(box.damans.length);
  });

  it("같은 제품을 다르게 적은 상자가 둘이면 보고 있던 상자로 읽는다", () => {
    const twice: IndexFile = { ...file, boxes: [{ s: "a", n: "린클 Prime300", g: "food-waste", f: [] }, { s: "b", n: "린클 프라임 300", g: "food-waste", f: [] }] };
    const text = "음식물처리기는 린클 프라임 300을 추천합니다. 냄새가 적고 조용합니다.";
    expect(readMine(text, twice, "a", 1)?.products.map((p) => p.slug)).toEqual(["a"]);
    expect(readMine(text, twice, "b", 1)?.products.map((p) => p.slug)).toEqual(["b"]);
  });

  it("아는 제품이 없으면 아무것도 고르지 않는다", () => {
    expect(readMine("냉장고는 용량이 넉넉한 것으로 고르시고, 설치할 자리를 먼저 재 보세요.", file)).toBeNull();
  });

  it("돌려보내는 이야기를 꺼낸 답인지 가린다", () => {
    const say = (more: string) => readMine(`견본전자 클린봇 R10 Ultra를 추천합니다. ${more}`, file, undefined, 1)!.back;
    expect(say("흡입력이 셉니다.")).toBe(false);
    expect(say("받은 날부터 7일 안에는 단순 변심이어도 반품할 수 있습니다.")).toBe(true);
  });
});

describe("이 탭에 남기는 것", () => {
  it("글 전체를 적어 두지 않는다", () => {
    const kept = JSON.stringify(readMine(ANSWER, file, undefined, 1));
    expect(kept).not.toContain("흡입력이 세고 물걸레를 스스로 빱니다");
    expect(kept).not.toContain("음악을 들으세요");
  });

  it("되살려도 같고, 남이 고친 값은 버린다", () => {
    const mine = readMine(ANSWER, file, undefined, 1)!;
    expect(parseMine(JSON.stringify(mine))).toEqual(mine);
    expect(hasBox(mine, bot.slug)).toBe(true);
    expect(hasBox(mine, "다른-상자")).toBe(false);
    for (const raw of [null, "", "{", "null", "[]", '{"products":"x"}', '{"products":[{"slug":1}],"answer":{"notes":[]}}', '{"products":[],"answer":{"notes":[{}]}}']) expect(parseMine(raw), String(raw)).toBeNull();
  });
});
