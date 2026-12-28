"use client";

// 컴퓨터에서 고른 상자를 휴대폰으로 옮긴다. 주소를 그림으로 바꾸는 일도 이 브라우저 안에서 한다.

import { encode } from "uqr";
import { Sheet } from "./Sheet";
import s from "./tophone.module.css";

/** 검은 칸만 모은 도형 */
const dots = (data: readonly (readonly boolean[])[]): string => data.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join("");

export const ToPhone = ({ onClose }: { onClose: () => void }) => {
  const url = new URL(window.location.href);
  url.hash = "";
  const { size, data } = encode(url.href, { ecc: "L", border: 0 });
  return (
    <Sheet title="휴대폰이 칼이 됩니다" onClose={onClose}>
      <div className={s.phone}>
        <svg viewBox={`-3 -3 ${size + 6} ${size + 6}`} role="img" aria-label="이 상자의 주소를 담은 QR 그림" shapeRendering="crispEdges">
          <path d={dots(data)} fill="currentColor" />
        </svg>
        <ol>
          <li>휴대폰 카메라로 비추면 이 상자가 휴대폰에서 열립니다.</li>
          <li>거기서 ‘휴대폰으로 긋기’를 누릅니다.</li>
          <li>흰 단추를 누른 채, 방금 온 상자의 테이프 위를 그으세요.</li>
        </ol>
      </div>
      <p className={s.here}>여기서는 노란 칼을 오른쪽 끝까지 밀면 뜯깁니다.</p>
    </Sheet>
  );
};
