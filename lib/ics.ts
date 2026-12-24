// 달력 파일(.ics) — 새로 재는 날과 반품 마감 전날, 두 번 알린다. 우리 서버를 거치지 않고 브라우저가 만든다.

import { addDays, type Day } from "./dates.ts";

export interface Remind {
  uid: string;
  day: Day;
  title: string;
  note: string;
  url: string;
}

const esc = (s: string): string => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const flat = (day: Day): string => day.replaceAll("-", "");

/** 한 줄은 75바이트까지 — 넘으면 다음 줄 앞에 빈칸을 두고 잇는다(RFC 5545) */
export const foldLine = (line: string): string => {
  const out: string[] = [];
  let now = "";
  let size = 0;
  const bytes = (c: string) => new TextEncoder().encode(c).length;
  for (const c of line) {
    const n = bytes(c);
    if (size + n > 74) {
      out.push(now);
      now = " ";
      size = 1;
    }
    now += c;
    size += n;
  }
  out.push(now);
  return out.join("\r\n");
};

export const calendar = (items: readonly Remind[], stamp: string): string =>
  [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//before-open//KO",
    "CALSCALE:GREGORIAN",
    ...items.flatMap((i) => [
      "BEGIN:VEVENT",
      `UID:${i.uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${flat(i.day)}`,
      `DTEND;VALUE=DATE:${flat(addDays(i.day, 1))}`,
      `SUMMARY:${esc(i.title)}`,
      `DESCRIPTION:${esc(`${i.note}\n${i.url}`)}`,
      `URL:${i.url}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(i.title)}`,
      // 하루 종일 일정이라 자정에서 아홉 시간 뒤 — 아침 아홉 시
      "TRIGGER:PT9H",
      "END:VALARM",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ]
    .map(foldLine)
    .join("\r\n");
