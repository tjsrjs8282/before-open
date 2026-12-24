import { describe, expect, it } from "vitest";
import { addDays, dotted, isDay, monthDayWeek, nextSunday, todayInKorea, weekday } from "@/lib/dates";
import { LAW } from "@/lib/law/articles";
import { leftUntil, returnDeadline } from "@/lib/law/deadline";
import { holidaysOf, lunarTable, restReason } from "@/lib/law/holidays";

describe("날짜", () => {
  it("한국 날짜로 센다", () => {
    // UTC 로는 아직 24일이지만 한국은 25일
    expect(todayInKorea(new Date("2026-12-24T15:30:00Z"))).toBe("2026-12-25");
    expect(todayInKorea(new Date("2026-12-24T14:59:00Z"))).toBe("2026-12-24");
  });

  it("달을 넘고 해를 넘는다", () => {
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("없는 날짜는 받지 않는다", () => {
    expect(isDay("2027-02-30")).toBe(false);
    expect(isDay("2027-2-3")).toBe(false);
    expect(isDay(null)).toBe(false);
    expect(isDay("2027-02-28")).toBe(true);
  });

  it("다음 측정은 늘 다음 일요일이다", () => {
    expect(nextSunday("2026-12-24")).toBe("2026-12-27");
    // 일요일에 받았으면 그다음 일요일
    expect(nextSunday("2026-12-27")).toBe("2027-01-03");
    expect(weekday(nextSunday("2027-02-10"))).toBe(0);
  });

  it("읽는 글", () => {
    expect(monthDayWeek("2026-12-31")).toBe("12월 31일(목)");
    expect(dotted("2026-12-20")).toBe("2026.12.20");
  });
});

describe("공휴일 — 관공서의 공휴일에 관한 규정", () => {
  it("음력 명절 날짜가 단기 달력과 같다", () => {
    const lunar = new Intl.DateTimeFormat("en-u-ca-dangi", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" });
    const at = (day: string) => lunar.format(new Date(`${day}T03:00:00Z`));
    for (const t of Object.values(lunarTable)) {
      expect(at(t.seollal)).toBe("1/1");
      expect(at(t.buddha)).toBe("4/8");
      expect(at(t.chuseok)).toBe("8/15");
    }
  });

  it("2027년 — 설날이 일요일이라 2월 9일이 대체공휴일", () => {
    const h = holidaysOf(2027);
    expect(h.get("2027-02-06")).toBe("설날 전날");
    expect(h.get("2027-02-07")).toBe("설날");
    expect(h.get("2027-02-08")).toBe("설날 다음 날");
    expect(h.get("2027-02-09")).toBe("설날 대체공휴일");
    expect(h.has("2027-02-10")).toBe(false);
  });

  it("2027년 — 토요일과 겹친 국경일 · 노동절도 대체공휴일이 생긴다", () => {
    const h = holidaysOf(2027);
    expect(h.get("2027-05-03")).toBe("노동절 대체공휴일"); // 5월 1일 토요일
    expect(h.get("2027-07-19")).toBe("제헌절 대체공휴일"); // 7월 17일 토요일
    expect(h.get("2027-08-16")).toBe("광복절 대체공휴일"); // 8월 15일 일요일
    expect(h.get("2027-10-04")).toBe("개천절 대체공휴일"); // 10월 3일 일요일
    expect(h.get("2027-10-11")).toBe("한글날 대체공휴일"); // 10월 9일 토요일
    expect(h.get("2027-12-27")).toBe("성탄절 대체공휴일"); // 12월 25일 토요일
  });

  it("현충일과 1월 1일은 겹쳐도 대체공휴일이 없다", () => {
    expect(holidaysOf(2027).has("2027-06-07")).toBe(false); // 6월 6일 일요일
    expect(holidaysOf(2028).has("2028-01-03")).toBe(false); // 1월 1일 토요일
  });

  it("2026년 — 부처님 오신 날(일) 대체공휴일 · 추석은 토요일과 겹쳐도 없다", () => {
    const h = holidaysOf(2026);
    expect(h.get("2026-05-25")).toBe("부처님 오신 날 대체공휴일");
    expect(h.get("2026-03-02")).toBe("삼일절 대체공휴일");
    expect(h.get("2026-08-17")).toBe("광복절 대체공휴일");
    expect(h.get("2026-10-05")).toBe("개천절 대체공휴일");
    expect(h.has("2026-09-28")).toBe(false); // 추석 다음 날이 토요일 — 제3조 제1항 제2호는 일요일만
  });

  it("쉬는 까닭", () => {
    expect(restReason("2026-12-25")).toBe("성탄절");
    expect(restReason("2026-12-26")).toBe("토요일");
    expect(restReason("2026-12-27")).toBe("일요일");
    expect(restReason("2026-12-28")).toBeNull();
  });
});

describe("반품 마감", () => {
  it("받은 날은 세지 않는다", () => {
    const d = returnDeadline("2026-12-24");
    expect(d.day).toBe("2026-12-31");
    expect(d.moved).toEqual([]);
  });

  it("7일째가 1월 1일이면 금 · 토 · 일을 지나 월요일까지", () => {
    const d = returnDeadline("2026-12-25");
    expect(d.seventh).toBe("2027-01-01");
    expect(d.moved).toEqual([
      { day: "2027-01-01", why: "새해 첫날" },
      { day: "2027-01-02", why: "토요일" },
      { day: "2027-01-03", why: "일요일" },
    ]);
    expect(d.day).toBe("2027-01-04");
  });

  it("설 연휴 앞에 받으면 연휴가 끝난 다음 날까지", () => {
    // 1월 30일(토)에 받으면 7일째가 2월 6일 — 설날 전날부터 대체공휴일까지 나흘을 지난다
    expect(returnDeadline("2027-01-30").day).toBe("2027-02-10");
  });

  it("어느 날 받아도 적어도 7일이고, 마감은 쉬는 날이 아니다", () => {
    for (let day = "2026-11-01"; day < "2028-12-01"; day = addDays(day, 1)) {
      const d = returnDeadline(day);
      expect(d.day >= addDays(day, 7)).toBe(true);
      expect(restReason(d.day)).toBeNull();
    }
  });

  it("받은 날부터 마감까지 새 측정(일요일)이 적어도 한 번은 있다", () => {
    for (let day = "2026-12-01"; day < "2027-12-01"; day = addDays(day, 1)) {
      expect(nextSunday(day) <= returnDeadline(day).day).toBe(true);
    }
  });

  it("남은 날", () => {
    expect(leftUntil("2026-12-31", "2026-12-24")).toEqual({ state: "open", days: 7 });
    expect(leftUntil("2026-12-31", "2026-12-31")).toEqual({ state: "last" });
    expect(leftUntil("2026-12-31", "2027-01-02")).toEqual({ state: "over", days: 2 });
  });
});

describe("조문", () => {
  it("법제처 본문과 글자가 같다", () => {
    expect(LAW.openIsFine.text).toBe("다만, 재화등의 내용을 확인하기 위하여 포장 등을 훼손한 경우는 제외한다.");
    expect(LAW.used.text).toBe("소비자의 사용 또는 일부 소비로 재화등의 가치가 현저히 감소한 경우");
    expect(LAW.lastDay.text).toBe("기간의 말일이 토요일 또는 공휴일에 해당한 때에는 기간은 그 익일로 만료한다.");
    expect(LAW.noDeal.text).toBe("제17조부터 제19조까지의 규정을 위반한 약정으로서 소비자에게 불리한 것은 효력이 없다.");
    expect(LAW.costTheirs.text).toBe("제17조제3항에 따른 청약철회등의 경우 재화등의 반환에 필요한 비용은 통신판매업자가 부담한다.");
    expect(LAW.firstDay.text).toBe("기간을 일, 주, 월 또는 연으로 정한 때에는 기간의 초일은 산입하지 아니한다.");
  });

  it("모두 법제처 주소를 달고 있다", () => {
    for (const a of Object.values(LAW)) expect(a.url).toMatch(/^https:\/\/www\.law\.go\.kr\/법령\//);
  });
});
