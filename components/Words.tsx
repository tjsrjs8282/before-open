// 인용한 글. 글자는 그대로 두고, '250만~290만' 같은 범위가 줄 끝에서 갈라지지 않게만 한다.

const RANGE = /(\S*\d\S*[~～]\S*\d\S*)/;
/** 이보다 길면 좁은 화면에서 칸을 넘칠 수 있어 그대로 둔다 */
const LONGEST = 14;

export const Words = ({ children }: { children: string }) =>
  children.split(RANGE).map((part, i) =>
    i % 2 === 1 && part.length <= LONGEST ? (
      <span key={i} className="whole">
        {part}
      </span>
    ) : (
      part
    ),
  );
