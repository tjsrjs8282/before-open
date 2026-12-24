// 닫는 따옴표와 뒤에 붙은 토씨를 한 덩어리로 묶는다.
// 크롬이 한글 앞의 닫는 따옴표를 줄바꿈 자리로 쳐서, 그냥 두면 ‘다만’ 다음 줄에 ‘이 나오면’이 온다.

import type { ReactNode } from "react";

export const Q = ({ children }: { children: ReactNode }) => <span className="whole">{children}</span>;
