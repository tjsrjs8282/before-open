// 그림 문자 — 택배 상자의 취급 표시처럼 한 가지 색으로, 멀리서도 읽히게 그렸다.
// 모두 48칸 눈금 위에 손으로 적은 도형이다. 남의 상표나 그림을 쓰지 않는다.

import type { ReactElement } from "react";
import type { TopicId } from "@/lib/daman/topics";

const line = { fill: "none", stroke: "currentColor", strokeWidth: 4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const DRAW: Record<TopicId, ReactElement> = {
  // 소리가 퍼지는 나팔
  noise: (
    <>
      <path d="M5 18h9L25 8v32L14 30H5z" fill="currentColor" />
      <path d="M31 17c4 4 4 10 0 14M37 11c8 7 8 19 0 26" {...line} />
    </>
  ),
  // 고리 달린 추
  weight: (
    <>
      <circle cx="24" cy="11" r="6" {...line} />
      <path d="M13 19h22l7 22a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="currentColor" />
    </>
  ),
  // 렌치
  service: (
    <path
      d="M42 13.5 35.6 20 28 12.400 34.500 6a11.500 11.500 0 0 0-14.700 14.200L6.300 33.700a5.600 5.600 0 0 0 8 8l13.500-13.500A11.500 11.500 0 0 0 42 13.500z"
      fill="currentColor"
    />
  ),
  // 금 간 잔 — 깨지기 쉬움
  durable: (
    <>
      <path d="M12 5h24l-1.500 12c-.8 6.400-4.600 10-8.500 10.900V39h8v4H14v-4h8V27.900C18.100 27 14.300 23.400 13.500 17z" fill="currentColor" />
      <path d="m25 5-4 8 6 4-4 7" fill="none" stroke="var(--mark-cut, #fff)" strokeWidth="2.600" strokeLinejoin="round" />
    </>
  ),
  // 김이 오르는 판
  heat: (
    <>
      <path d="M14 32c-5-6 5-10 0-17M24 32c-5-6 5-13 0-22M34 32c-5-6 5-10 0-17" {...line} />
      <path d="M6 39h36v5H6z" fill="currentColor" />
    </>
  ),
  // 앉은 사람
  body: (
    <>
      <circle cx="17" cy="9" r="5" fill="currentColor" />
      <path d="M17 18v13h14l4 11" {...line} strokeWidth="6" />
      <path d="M8 16v24h17" {...line} strokeWidth="3.500" />
      <path d="M18 21h11" {...line} />
    </>
  ),
  // 두 발 플러그
  fit: (
    <>
      <path d="M12 17h24v7a12 12 0 0 1-9.500 11.700V44h-5v-8.300A12 12 0 0 1 12 24z" fill="currentColor" />
      <path d="M18 16V6M30 16V6" {...line} strokeWidth="5" />
    </>
  ),
  // 거의 빈 건전지
  power: (
    <>
      <rect x="4" y="14" width="36" height="21" rx="3" {...line} />
      <path d="M43 20v9" {...line} strokeWidth="4.500" />
      <path d="M9 19h7v11H9z" fill="currentColor" />
    </>
  ),
  // 빗자루
  care: (
    <>
      <path d="M40 6 26 21" {...line} strokeWidth="5" />
      <path d="M20.500 17.500 30 27 21 42 5 36z" fill="currentColor" />
      <path d="m12 38 6-9M17 40l6-10" fill="none" stroke="var(--mark-cut, #fff)" strokeWidth="2.200" strokeLinecap="round" />
    </>
  ),
  // 물음표가 뜬 휴대폰
  app: (
    <>
      <rect x="12" y="4" width="24" height="40" rx="4" {...line} />
      <path d="M20 19c0-5.500 8-5.500 8 0 0 3-4 3.200-4 6.500" {...line} strokeWidth="3.500" />
      <circle cx="24" cy="32" r="2.500" fill="currentColor" />
    </>
  ),
  // 자리를 밀어내는 상자
  size: (
    <>
      <path d="M15 8h18v18H15z" fill="currentColor" />
      <path d="M6 38h36M6 38l6-5M6 38l6 5M42 38l-6-5M42 38l-6 5" {...line} />
    </>
  ),
  // 원화
  price: (
    <>
      <circle cx="24" cy="24" r="19" {...line} />
      <path d="m14 16 4.500 16L24 18l5.500 14L34 16M12.500 23h23" {...line} strokeWidth="3.200" />
    </>
  ),
  // 바닥을 가리키는 눈금
  perform: (
    <>
      <path d="M6 35a18 18 0 1 1 36 0" {...line} />
      <path d="m24 35-10.500-7" {...line} strokeWidth="5" />
      <circle cx="24" cy="35" r="4.500" fill="currentColor" />
    </>
  ),
  // 느낌표 세모
  etc: (
    <>
      <path d="M24 5 45 42H3z" fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 18v11" fill="none" stroke="var(--mark-cut, #fff)" strokeWidth="4.500" strokeLinecap="round" />
      <circle cx="24" cy="36" r="2.700" fill="var(--mark-cut, #fff)" />
    </>
  ),
};

export const TopicMark = ({ topic, size = 48 }: { topic: TopicId; size?: number }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false">
    {DRAW[topic]}
  </svg>
);

/** 상자에 찍힌 취급 표시 셋 — 이쪽이 위 · 젖지 않게 · 깨지기 쉬움 */
export const CareMarks = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 176 56" className={className} aria-hidden="true" focusable="false">
    <g fill="currentColor">
      <path d="M16 6 26 20h-6v22h-8V20H6zM40 6l10 14h-6v22h-8V20h-6zM4 47h48v4H4z" />
      <path d="M87 9a27 27 0 0 1 27 23c-3-3.500-8-3.500-11 0-3.500-3.500-9-3.500-12 0h-1.800v13a7 7 0 0 1-14 0h4a3 3 0 0 0 6 0V32H83c-3-3.500-8.500-3.500-12 0-3-3.500-8-3.500-11 0A27 27 0 0 1 87 9zM68 3l2.500 6M80 1l1 6M106 3l-2.500 6M94 1l-1 6" stroke="currentColor" strokeWidth="1.500" />
      <path d="M134 4h30l-2 16c-1 8-5.500 12.500-10.500 13.600V47H160v4h-22v-4h8.500V33.600C141.500 32.500 137 28 136 20z" />
    </g>
  </svg>
);

/** 상자 칼 */
export const Cutter = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 92 40" className={className} aria-hidden="true" focusable="false">
    <path d="M66 13h13l11 13H66z" fill="#d9dde0" stroke="#17130f" strokeWidth="2" strokeLinejoin="round" />
    <path d="M71 13v13M76 13l5 13" stroke="#17130f" strokeWidth="1.300" fill="none" />
    <path d="M8 8h50a10 10 0 0 1 10 6v13a8 8 0 0 1-8 5H14A12 12 0 0 1 2 20 12 12 0 0 1 8 8z" fill="#ffce1b" stroke="#17130f" strokeWidth="2.500" />
    <path d="M22 14h30v8H22z" fill="#17130f" />
    <path d="M38 11h9v14h-9z" fill="#fff" stroke="#17130f" strokeWidth="2" />
    <circle cx="12" cy="20" r="2.500" fill="#17130f" />
  </svg>
);

/** 화면 가득한 칼의 날 — 칼끝이 그림의 오른쪽 위 모서리에 있다 */
export const Blade = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 84 260" className={className} aria-hidden="true" focusable="false">
    <path d="M14 300V44L69 3v297z" fill="#d9dde0" stroke="#17130f" strokeWidth="4.500" strokeLinejoin="round" />
    <path d="M57 14.500V300h9.800V7.200z" fill="#fff" />
    <path d="M14 92 69 51M14 140 69 99M14 188l55-41M14 236l55-41" stroke="#17130f" strokeWidth="2.600" fill="none" />
  </svg>
);

/** 칼날이 나온 휴대폰 */
export const PhoneBlade = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 36" className={className} aria-hidden="true" focusable="false">
    <path d="M6 12.500V8.200L18 .8v11.700z" fill="#d9dde0" stroke="currentColor" strokeWidth="1.800" strokeLinejoin="round" />
    <rect x="3" y="12.500" width="18" height="22" rx="3" fill="#ffce1b" stroke="currentColor" strokeWidth="2.200" />
    <path d="M12 17.500v7" stroke="currentColor" strokeWidth="4.400" strokeLinecap="round" />
    <path d="M9 30.500h6" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" />
  </svg>
);

export const ArrowDown = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
    <path d="M5 9h14l-7 9z" fill="currentColor" />
  </svg>
);

export const OutLink = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" className={className} aria-hidden="true" focusable="false">
    <path d="M6 3h7v7M13 3 4 12" fill="none" stroke="currentColor" strokeWidth="1.800" />
  </svg>
);
