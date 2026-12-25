/**
 * 움직임이 끝날 때까지 기다린다. 끝났다는 알림은 화면을 그릴 때에야 오니,
 * 바쁜 기기에서 그리기가 밀리면 늦어도 ms 뒤에는 다음 일로 넘어간다.
 */
export const over = (moves: readonly Animation[], ms: number): Promise<unknown> =>
  Promise.race([Promise.all(moves.map((move) => move.finished)), new Promise((go) => setTimeout(go, ms))]);
