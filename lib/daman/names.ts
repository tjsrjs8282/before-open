// GenRank.com 이 적어 준 이름 가운데 상자에 담을 물건을 가린다.
// 답은 물건 말고도 앱 · 가게 · 게임 · 부품을 부른다 — '밀리의 서재를 쓸 수 없습니다' 의 밀리의 서재는 산 물건이 아니다.

const APPS =
  "밀리의 서재|리디(?:북스|셀렉트)?|교보문고(?: sam)?|예스24|알라딘|영풍문고|윌라|구글 (?:플레이|홈|북스|드라이브)|google (?:play|home|drive|tv)|android tv|안드로이드 tv|onedrive|overdrive|kindle (?:app|store)|아마존 킨들 스토어|amazon music|크레마 클럽|넷플릭스|netflix|유튜브|youtube|디즈니\\+?|티빙|왓챠|스포티파이|spotify|멜론|카카오톡|나이키 런 클럽|스트라바|strava|garmin connect|가민 커넥트|삼성 헬스|samsung health|apple pay|애플페이|삼성페이|(?:애플 )?(?:홈킷|homekit)|(?:삼성전자 )?스마트싱스|smartthings|lg thinq|thinq|lg webos|webos|샤오미 미홈 앱|미홈|mi home|tp-link tether|알렉사|alexa|adobe premiere pro|photoshop|포토샵";
const SHOPS = "쿠팡|네이버(?: 쇼핑)?|스마트스토어|아마존|amazon|알리익스프레스|aliexpress|다나와|당근|롯데하이마트|하이마트|이마트|홈플러스|다이소|신세계몰|현대h몰|ns홈쇼핑|cj 온스타일|에누리|번개장터|중고나라|[^/]*(?:플래그십 스토어|공식몰|할인 스토어|education store)";
const GAMES = "오버워치\\d?|발로란트|배틀그라운드|리그 오브 레전드|fc ?온라인|로스트아크";
const PARTS = "(?:nvidia )?(?:geforce |지포스 )?(?:rtx|gtx) ?\\d{3,4}.*|m\\d(?: (?:칩셋|칩|pro|max))?|(?:amd )?라이젠.*|인텔.*|(?:microsoft )?(?:windows|윈도우?)(?: ?\\d+)?|(?:android|안드로이드|ios|macos|wear ?os|watchos|타이젠 ?os)(?: ?[\\d.]+)?";
const NOT_THING = new RegExp(`^(?:${[APPS, SHOPS, GAMES, PARTS].join("|")})$`);

/** 괄호 안은 설명이다 — '블루밍 (비데 브랜드)' · '아마존 (쇼핑몰 플랫폼)' */
const outside = (name: string): string => name.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();

/** 사는 물건을 부르는 이름인가 — 앱 · 가게 · 게임 · 부품은 아니다 */
export const isThing = (name: string): boolean => !NOT_THING.test(outside(name).toLowerCase());

const MAKER = /^\S+\s+(?:electronics|sds|전자|코리아|korea|inc\.?|corporation)$/i;
/** 여럿을 묶어 부르는 말과 규격 — 'QCY 시리즈' · 'ASUS Wi-Fi 7' 에서 이것을 빼면 만든 곳만 남는다 */
const FAMILY = /(?:^|\s)(?:시리즈|라인(?:업)?|계열|제품군|series|line-?up|wi-?fi\s?\d\w?|와이파이\s?\d\w?)(?=\s|$)/gi;
/** 만든 곳 이름뿐인 것은 상자가 되지 못한다 — 숫자가 있거나 두 낱말은 되어야 제품이다 */
export const isProduct = (name: string): boolean => {
  const bare = outside(name).replace(FAMILY, " ").trim();
  return isThing(name) && !MAKER.test(bare) && (/\d/.test(bare) || bare.split(/\s+/).length >= 2);
};
