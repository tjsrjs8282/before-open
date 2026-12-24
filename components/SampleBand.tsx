import s from "./pages.module.css";

/** 견본 자료로 돌 때 모든 화면 맨 위에 붙는 띠 — 지어낸 말을 진짜 AI 답으로 읽지 않게 */
export const SampleBand = () => (
  <p className={s.sample} role="note">
    <b>견본 자료입니다.</b> 지어낸 이름과 말이고, 실제 AI 답이 아닙니다.
  </p>
);
