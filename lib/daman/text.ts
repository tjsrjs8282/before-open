// AI 답 전문을 읽을 수 있는 덩이로 나눈다 — 제목 · 줄 · 표의 줄.
// 글자를 고치지 않는다. 덜어 내는 것은 꾸밈 기호와 각주 번호, 붙어 나온 출처 주소뿐이다.

export type Block =
  /** bullet — '- **제품 이름**' 처럼 글머리에서 온 제목이면 그 깊이. 들여쓴 줄까지만 이 제목의 것이다 */
  | { kind: "heading"; level: number; text: string; bullet?: number }
  /** gap — 바로 위가 빈 줄이다 */
  | { kind: "line"; depth: number; bullet: boolean; text: string; gap?: true }
  /** 표의 한 줄 — table 이 같으면 같은 표다 */
  | { kind: "row"; table: number; heads: string[]; cells: string[] };

const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}]/gu;

/** 한 줄 안의 꾸밈을 걷는다 */
export const plain = (raw: string): string =>
  raw
    // [글](주소) → 글, 맨 주소와 (price.example.com) 같은 출처 꼬리표는 뺀다
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\(\s*\[[^\]]*\]\([^)]*\)(?:\s*[,;·]\s*\[[^\]]*\]\([^)]*\))*\s*\)/g, "")
    .replace(/\[([^\]]+)\]\((?:https?:)?\/\/[^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[([]\s*(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?(?:\s*[,;·]\s*(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?)*\s*[)\]]/gi, "")
    // 각주 [1] · [1, 2] · 【3†source】
    .replace(/\[\s*\d+(?:\s*[,–-]\s*\d+)*\s*\]/g, "")
    .replace(/【[^】]*】/g, "")
    // 화면 읽기용으로 붙어 온 표시와 잘린 꼬리표
    .replace(/\[강조 표시 (?:시작|끝|종료)\]/g, "")
    .replace(/이 (?:제품|상품)의 상세 페이지로 이동합니다\.?/g, " ")
    .replace(/_[A-Za-z0-9-]{10,}(?:_\d+)*/g, "")
    .replace(/(^|\s)_(?=[A-Za-z0-9-]*[A-Z])[A-Za-z0-9-]{4,}(?:_\d+)*/g, "$1")
    // '40 \\~ 60%' 의 빗금
    .replace(/\\([~*_#|<>()[\]-])/g, "$1")
    // 칸 안의 줄바꿈은 문장이 갈리는 자리다
    .replace(/\s*<br\s*\/?>\s*/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, " ")
    .replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, "$2")
    .replace(/\*\*|__|`+/g, "")
    .replace(/(^|[\s(])\*(?=\S)([^*\n]*?\S)\*(?=[\s.,:)]|$)/g, "$1$2")
    // 인용 뒤에 붙은 영어 원문
    .replace(/\s*\((?=[^()가-힣]{24,}\))[^()]*[a-z]{3}[^()]*\)/g, "")
    .replace(EMOJI, "")
    .replace(/[\u200B-\u200F\u2060\uFEFF]/g, "")
    .replace(/[\u00A0\t ]+/g, " ")
    .replace(/\s+([.,!?)])/g, "$1")
    .trim();

const RULE = /^\s*(?:[-*_]\s*){3,}$/;
/** '[3] [가정용 프린터 추천!](주소)' — 답 끝에 늘어선 출처 목록은 AI 가 한 말이 아니다 */
const CITED = /^\s*(?:[-*•]\s*)?\[\d+\]\s*:?\s*(?:\[|https?:)/;
const DIVIDER = /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/;
/** 표의 머리나 줄머리에 흔히 놓이는 말 — 제품 이름이 아니다 */
export const HEAD_WORD = /^(?:추천(?:\s*(?:제품|모델|대상|상황))?|제품(?:명|\s*이름)?|모델(?:명)?|구분|(?:비교\s*)?항목|이름|순위|번호|브랜드|가격(?:대)?|(?:대략적인|예상|참고|온라인)\s*가격(?:대)?|(?:주요\s*|핵심\s*)?(?:특징|장점|강점|기능|사양|스펙)|장단점|한\s*줄\s*평|총평|잘 맞는 (?:경우|사람)|추천\s*(?:이유|용도|대상)|참고할\s*점|주의할\s*점|아쉬운\s*점|단점|유의(?:점|사항)|용도|비고)$/;

const tabbed = (line: string | undefined): boolean => line !== undefined && /\S\t+\S/.test(line);

const rowAt = (lines: readonly string[], i: number): string[] | null => {
  const line = lines[i]!;
  if (/\|/.test(line)) {
    const cells = line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|");
    return cells.length >= 2 ? cells : null;
  }
  // 화면에서 옮긴 표는 칸 사이가 탭이다. 들여쓴 줄과 헷갈리지 않게 찬 칸이 둘은 있어야 하고, 두 칸짜리는 위나 아래 줄도 그래야 한다
  const cells = line.split("\t");
  if (cells.filter((c) => c.trim()).length < 2) return null;
  return cells.length >= 3 || tabbed(lines[i - 1]) || tabbed(lines[i + 1]) ? cells : null;
};

/** 금이 없는 표의 첫 줄이 머리인가 — 아는 머릿말로 시작하고 칸마다 짧다 */
const startsAsHead = (cells: readonly string[]): boolean => {
  const filled = cells.filter(Boolean);
  if (filled.some((c) => c.length > 40 || /(?:[.!?]|[다요])$/.test(c))) return false;
  return !cells[0] || HEAD_WORD.test(cells[0]) || filled.filter((c) => HEAD_WORD.test(c)).length >= 2;
};

export const blocksOf = (raw: string): Block[] => {
  const out: Block[] = [];
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  let table = 0;
  let inside = false;
  let heads: string[] = [];

  for (const [i, line] of lines.entries()) {
    if (DIVIDER.test(line)) continue;

    const cells = rowAt(lines, i)?.map(plain);
    if (cells && cells.some(Boolean)) {
      // 바로 아래가 금이면 무슨 말이 적혀 있든 머리다
      const ruled = DIVIDER.test(lines[i + 1] ?? "");
      const isHead = ruled || cells.filter(Boolean).every((c) => HEAD_WORD.test(c)) || (!inside && startsAsHead(cells));
      if (!inside || ruled) {
        table++;
        heads = [];
      }
      inside = true;
      if (isHead) heads = cells;
      else out.push({ kind: "row", table, heads, cells });
      continue;
    }
    const gap = i > 0 && (lines[i - 1] ?? "").trim() === "";
    if (line.trim() !== "") inside = false;
    if (line.trim() === "" || RULE.test(line) || CITED.test(line)) continue;

    const mark = /^(\s*)(#{1,6})\s+(.*)$/.exec(line);
    if (mark) {
      const text = plain(mark[3] ?? "").replace(/^\d+[.)]\s*/, "");
      if (text) out.push({ kind: "heading", level: (mark[2] ?? "#").length, text });
      continue;
    }

    const item = /^(\s*)(?:[-*•·▪◦‣–]|\d{1,2}[.)]|[①-⑳])\s+(.*)$/.exec(line);
    const indent = (item?.[1] ?? /^\s*/.exec(line)?.[0] ?? "").replace(/\t/g, "    ").length;
    const body = (item?.[2] ?? line).trim();
    const bold = /^(?:\d{1,2}[.)]\s*)?(?:\*\*|__)([^*_].*?)(?:\*\*|__)\s*:?$/.exec(line.trim()) ?? /^(?:\*\*|__)([^*_].*?)(?:\*\*|__)\s*:?$/.exec(body);
    const text = plain(body).replace(/^\d+[.)]\s+/, "");
    if (!text) continue;

    // 한 줄이 통째로 굵으면 제목이다 — '1. **제품 이름**' 꼴이 여기 든다
    const depth = Math.min(4, Math.floor(indent / 2));
    if (bold && text.length <= 70 && !/[.!?]$/.test(text)) out.push({ kind: "heading", level: item ? 5 : 4, text: text.replace(/:$/, ""), ...(/^\s*[-*•·▪◦‣–]\s/.test(line) && { bullet: depth }) });
    else out.push({ kind: "line", depth, bullet: Boolean(item), text, ...(gap && { gap }) });
  }
  return out;
};

/** 덩이의 글만 차례대로 — 표는 칸마다 하나 */
export const linesOf = (raw: string): string[] => blocksOf(raw).flatMap((b) => (b.kind === "row" ? b.cells : [b.text]));

/** 문장으로 나눈다 — 4.5kg 의 점이나 (약 3.2kg) 안에서는 나누지 않는다 */
export const sentencesOf = (text: string): string[] => text.split(/\n|\s[•▪◦‣✓✔]\s/).flatMap(split);

const split = (text: string): string[] => {
  const out: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c !== "." && c !== "!" && c !== "?" && c !== "…") continue;
    const after = text[i + 1];
    if (after !== undefined && /["'”’)\]」』]/.test(after)) i++;
    const next = text[i + 1];
    if (next !== undefined && !/\s/.test(next)) {
      // '좋습니다.다만' 처럼 붙여 쓴 글은 한글 종결어미 뒤에서만 나눈다
      if (!(c === "." && /[다요죠음함됨임]/.test(text[i - 1] ?? "") && /[가-힣]/.test(next))) continue;
    }
    if (c === "." && /\b(?:vs|etc|no|approx|e\.g|i\.e)$/i.test(text.slice(start, i))) continue;
    const one = text.slice(start, i + 1).trim();
    if (one) out.push(one);
    start = i + 1;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
};

/** 받침이 ㅁ 인 이름말 — '4K 60프레임' 은 말끝이 아니다 */
const NOUN_END = /(?:프레임|게임|타임|스팀|빔|시스템|프로그램|플랫폼|알루미늄|티타늄|필름|램|캠|줌|홈|메모리폼|크림|볼륨|아이템|드럼|소음|잡음|처음|다음|마음|이름|그림|힘|짐|팀|밤|봄|몸)$/;

/** 말끝이 있는 글인가 — '…합니다' · '…해요' · '도크가 큼'(받침이 ㅁ). 제목과 이름에는 말끝이 없다 */
export const isClause = (text: string): boolean => {
  const body = text.replace(/[\s"'”’)\].!?…]+$/, "");
  if (NOUN_END.test(body)) return false;
  const last = body.at(-1) ?? "";
  return /[다요죠]/.test(last) || (/[가-힣]/.test(last) && (last.charCodeAt(0) - 0xac00) % 28 === 16);
};
