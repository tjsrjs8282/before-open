import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** 홈 화면 아이콘 — 모서리가 들린 스티커 */
const Icon = () =>
  new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#cba370" }}>
      <svg width="180" height="180" viewBox="0 0 64 64">
        <path d="M6 6h52v33L39 58H6z" fill="#ffce1b" />
        <path d="M58 39 39 58V45a6 6 0 0 1 6-6z" fill="#f1ebdd" />
        <path d="M6 6h52v33L39 58H6zM58 39H45a6 6 0 0 0-6 6v13" fill="none" stroke="#17130f" strokeWidth="3.6" strokeLinejoin="round" />
        <path d="M15 17h23v7H22v11h16v7H15zM41 14h7v13h6v7h-6v7h-7z" fill="#17130f" />
      </svg>
    </div>,
    size,
  );
export default Icon;
