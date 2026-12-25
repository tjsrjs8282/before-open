# 뜯기 전에

**[before-open.vercel.app](https://before-open.vercel.app)** · [1분 영상](https://youtube.com/shorts/hWzeHpIyCwo)

AI한테 묻고 산 물건이 도착한 날, 상자를 뜯기 전에 여는 웹앱입니다. 가입도 설치도 없습니다.

같은 제품을 권하면서도 어떤 AI는 "다만, 카펫 먼지 흡입은 약합니다"라고 말하고 어떤 AI는 말하지 않습니다. 이 앱은 **내가 물어본 AI가 빼놓은 '다만'** 을 상자에 붙은 경고 스티커로 보여 줍니다. 한 장씩 떼고 칼로 테이프를 가르면 이번에는 법의 '다만'이 나옵니다. "다만, 재화등의 내용을 확인하기 위하여 포장 등을 훼손한 경우는 제외한다." 뜯어도 돌려보낼 수 있다는 뜻입니다. 그 밑에 반품할 수 있는 마지막 날, 켜기 전에 볼 것, 판매자에게 보낼 글이 있습니다. 순위를 매기거나 AI끼리 견주는 앱이 아닙니다.

<p>
  <img src="docs/screens/1-outside.jpg" width="24%" alt="송장과 ‘다만’ 스티커가 붙은 택배 상자">
  <img src="docs/screens/2-peel.jpg" width="24%" alt="스티커를 반쯤 뗀 모습">
  <img src="docs/screens/3-open.jpg" width="24%" alt="상자 속의 법 조문과 ‘뜯어도 됩니다’">
  <img src="docs/screens/5-back.jpg" width="24%" alt="판매자에게 보낼 글과 산 곳의 주문 목록">
</p>

## 돌리는 법

Node 22.18 이상이 필요합니다. 키가 없어도 저장소의 `data/` 로 돕니다.

```bash
npm install
npm run dev                  # http://localhost:3060

cp .env.example .env.local   # 새 답을 받으려면 GENRANK_API_KEY= 뒤에 키를 적습니다
npm run sync                 # 최근 9주의 답을 받습니다. 하루 몫이 끝나면 멈추고 다음에 이어 받습니다
npm run data                 # 짧은 인용만 뽑아 data/ 에 씁니다

npm run verify               # 타입 · 린트 · 단위 시험
npm run test:e2e             # 운영 빌드를 띄워 화면 시험
```

## GenRank.com을 쓰는 곳

출처: [GenRank.com](https://www.genrank.com). 일요일마다 AI 여섯 곳(ChatGPT, Claude, Gemini, 네이버 AI 브리핑, 네이버 AI탭, 구글 AI 개요)에 한국어로 물어 남긴 답입니다.

| | |
|---|---|
| 부르는 API(v2) | `GET /runs`, `GET /questions/results`, `GET /questions/{slug}/results`. 부르는 곳은 [`lib/genrank/client.ts`](lib/genrank/client.ts) 하나입니다 |
| 받아 두는 것 | 택배로 오는 물건 42가지, 질문 75개의 답 9주치. 답 전문은 저장소에 올리지 않고, 짧은 인용과 어디서 왔는지만 `data/` 에 둡니다 |
| 새 주가 나오면 | [`weekly.yml`](.github/workflows/weekly.yml)이 아침저녁으로 `GET /runs` 를 보고, 다 잰 새 주가 있으면 없는 답만 받아([`plan.ts`](lib/genrank/plan.ts)의 `planSync`) `data/` 를 다시 쓰고 배포합니다. 저장소 비밀값 `GENRANK_API_KEY` 가 있어야 돕니다 |
| 화면의 링크 | 스티커의 '원문', '켜기 전에 볼 것'의 날짜, 물은 말 화면의 출처를 누르면 GenRank.com의 **그 질문**이, 송장의 출처를 누르면 **그 제품**이 열립니다. 모아서 센 숫자의 출처는 읽은 질문 75개를 하나씩 이어 둔 `/how#asked` 로 갑니다. 인용마다 잰 날이 붙습니다([`lib/site.ts`](lib/site.ts)의 `genrank`) |
| API 키 | 받는 스크립트만 읽습니다. 화면과 브라우저 코드에는 없습니다([`rules.test.ts`](tests/rules.test.ts)) |

## 안 될 때 보이는 것

말은 모두 [`lib/trouble.ts`](lib/trouble.ts)에 있고, 하나씩 일으켜 화면에 나오는지 보는 시험이 [`e2e/trouble.spec.ts`](e2e/trouble.spec.ts)에 있습니다. 그림은 [느릴 때](docs/screens/7-slow.jpg), [찾는 것이 없을 때](docs/screens/8-none.jpg), [끊겼을 때](docs/screens/9-offline.jpg).

| 언제 | 화면에 나오는 말 | 코드 |
|---|---|---|
| 목록이 4초 넘게 안 올 때 | "연결이 느립니다. 조금만 더 기다려 주세요." 20초가 지나면 '다시 가져오기' | `components/useIndex.ts` |
| 고른 상자가 늦게 올 때 | "이 상자를 가져오는 중입니다." 앞 상자는 흐려져 눌리지 않습니다 | `components/Parcel.tsx` |
| 인터넷이 끊겼을 때 | "인터넷이 끊겼습니다. 이 화면은 그대로 쓸 수 있습니다." 그사이 고른 상자는 연결되면 저절로 열립니다 | `components/Offline.tsx` |
| 목록 요청이 오류일 때 | "물건 목록을 가져오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요." | `components/Pickers.tsx` |
| API 오류로 새 답을 아흐레 넘게 못 받았을 때 | "새로 잰 답을 아직 가져오지 못했습니다. 12월 20일에 잰 답까지만 붙어 있습니다." | `components/Parcel.tsx` |
| 찾는 이름이 없을 때 | "'김치냉장고'에 맞는 제품이 없습니다. 이름을 줄여 보거나, 글자를 지우고 물건 종류에서 골라 보세요." | `components/Pickers.tsx` |
| 물어본 AI가 권한 적 없는 제품일 때 | "ChatGPT는 권한 기록이 없어 다른 곳의 말만 붙였습니다" | `components/Parcel.tsx` |
| 새로 붙은 말이 없을 때 | "12월 20일에 잰 답까지 보니 새로 붙은 말은 없습니다." | `components/MyBoxes.tsx` |
| 복사나 스크립트가 막혔을 때, 화면이 멈췄을 때 | 손으로 복사하는 법, 펴 둔 상자 속, '다시 해 보기' | `components/Inside.tsx`, `app/error.tsx` |

## 휴대폰 화면

택배를 뜯는 자리에서 한 손으로 여는 화면이라 휴대폰부터 짰습니다. 아래 값은 시험([`touch`](e2e/touch.spec.ts), [`layout`](e2e/layout.spec.ts))이 잽니다.

- **차례**: 송장, 스티커, 칼. 폭 360부터 셋이 첫 화면에 다 들어오고, 320부터 옆으로 넘치지 않습니다.
- **글꼴과 색**: 상자에 찍는 말은 가석 원, 읽을 것은 Gothic A1. 골판지 `#cba370`, 먹 `#2b1d12`, 종이 `#fbfaf5`, 경고 노랑 `#ffce1b`과 빨강 `#cf2418`.
- **크기**: 본문 15.5에서 17, 가장 작은 글자 12(폭 350 아래에서만 11.5). 단추와 줄은 높이 44 이상, 붙어 있는 출처는 28 이상. 글자 대비 4.5:1 이상(큰 글자는 3:1).
- **손**: 스티커는 손가락을 따라 말리고, 조금만 들고 놓으면 도로 붙습니다. 눌러도, 키보드로도 떨어집니다. 움직임 줄이기를 켜면 바로 바뀝니다.
- **넓은 화면**: 1180부터 송장은 왼쪽에 두고 스티커를 오른쪽에 흩어 붙입니다([그림](docs/screens/wide.jpg)).

## 화면

| 주소 | 하는 일 |
|---|---|
| `/`, `/b/[제품]` | 온 물건, 물어본 AI, 받은 날을 고르면 스티커와 반품 마감이 바뀝니다. '돌려보내기'를 고르면 판매자에게 보낼 글이 나오고, 밑에서 쿠팡 · 네이버 · 11번가 · SSG.COM의 주문 목록이 열립니다. 또렷한 '다만'을 찾지 못한 제품에는 빈 스티커가 붙습니다 |
| `/k`, `/k/[물건]` | 물건마다 '다만'이 붙은 제품과 확인할 것. 목록에 없는 제품도 물건 이름으로 엽니다 |
| `/q/[질문]` | AI에게 물은 말로 온 물건을 찾습니다([그림](docs/screens/6-question.jpg)) |
| `/my` | 뜯은 상자가 저절로 쌓이고, 그 뒤 새로 나온 '다만'의 수와 남은 날을 알려 줍니다. 이 브라우저에만 저장합니다 |
| `/how` | '다만'을 고르는 규칙, 센 숫자, 읽은 질문 |

반품 마감은 전자상거래법 제17조와 민법 제157조 · 제161조대로 셈합니다. 받은 날은 빼고 7일, 마지막 날이 토요일이나 공휴일이면 다음 날로 밀립니다. 대체공휴일도 셈합니다(`lib/law`).

## 세어 보고 안 것

2026년 12월 20일까지 9주치 답 3,711개에서 셌습니다. 새 주가 담기면 화면의 숫자는 저절로 바뀝니다. 센 방법과 얼마나 맞는지는 `/how` 에 적었습니다.

- AI가 제품을 권한 21,463번 가운데 적어도 11,000번은 '다만'이 한마디도 없었습니다.
- 검색 결과 맨 위에 뜨는 답일수록 더했습니다. 말이 없던 몫이 네이버 AI 브리핑은 84%, 구글 AI 개요는 72%, 나머지 네 곳은 38%에서 53%였습니다.
- 두 곳 이상이 권했고 '다만'이 적힌 제품 362개 가운데 228개에는, 그 말을 하나도 하지 않고 권한 곳이 있었습니다. 그래서 물어본 AI를 고르게 했습니다.

## 어디에 있나

| 하는 일 | 코드 |
|---|---|
| 답에서 '다만'을 글자 그대로 고르기 | `lib/daman` 의 `text.ts`(문장으로 나누기), `pick.ts`(가리기), `notes.ts` · `who.ts`(어느 제품 이야기인지) |
| 물어본 AI가 이 말을 했는지, 같은 이야기인지 | `lib/daman/box.ts` 의 `viewFor`, `topics.ts`, `alike.ts` |
| 스티커 떼기, 테이프 가르기, 뚜껑 열기 | `lib/peel.ts`, `components/peeler.ts`, `components/Tape.tsx`, `components/flaps.ts` |
| 반품 마감과 달력 파일 | `lib/law/deadline.ts`, `lib/law/holidays.ts`, `lib/ics.ts` |
| 판매자에게 보낼 글과 산 곳의 주문 목록 | `lib/words.ts` 의 `returnLetter`, `lib/shops.ts` |
| 뜯은 상자를 쌓고 새 '다만' 세기 | `lib/saved.ts`, `components/MyBoxes.tsx` |
| 물은 말마다 권한 것 | `lib/daman/asked.ts` |
| 화면마다 제목 · 설명 · 공유 그림 | `app/b/[slug]`, `app/k/[key]`, `app/q/[slug]`, `lib/og.tsx` |

`data/` 가 비어 있으면 견본(`fixtures/`)으로 돕니다. 견본은 지어낸 이름과 말이고, 모든 화면 위에 견본이라는 띠가 붙으며, 운영에는 올라가지 않습니다.

## 지키는 것

- 답 전문은 저장소에도 화면에도 싣지 않습니다. 글을 새로 쓰지 않고, 누구 이야기인지 또렷하지 않은 말은 버립니다.
- 브라우저는 이 서버하고만 통신합니다. 방문자를 세거나 따라다니지 않습니다. 앱이 도는 동안에는 AI를 부르지 않습니다.
- 제품이 좋다 나쁘다를 매기지 않습니다. 브랜드 이름은 글자로만 적고 로고를 쓰지 않습니다.
- 법률 상담이 아닙니다. 조문은 `lib/law/articles.ts` 에 글자 그대로 있고, 화면에서 국가법령정보센터로 이어집니다.

## 빌려 쓴 것

- 자료: [GenRank.com](https://www.genrank.com)
- 글꼴: 가석 원, Gothic A1, 나눔고딕코딩. 모두 SIL Open Font License 1.1이고, `@fontsource` 꾸러미에서 쓰는 글자만 추렸습니다. 저작권 표시와 전문은 [`app/fonts/OFL.txt`](app/fonts/OFL.txt)에 있습니다
- 틀: Next.js 16, React 19
- 골판지 결은 `scripts/kraft.ts` 가 셈으로 그린 것이고, 그림 표시와 스티커는 이 저장소에서 새로 그렸습니다. 사진 · 음악 · 남의 그림은 없습니다.
- 설계 · 코드 · 시험 · 글을 Claude Code(Claude Opus 5.6)와 함께 만들었습니다.

## 라이선스

코드는 [MIT](LICENSE)입니다. 가져다 고쳐 쓰셔도 됩니다. 두 가지는 MIT에 들지 않습니다.

- 글꼴은 SIL Open Font License 1.1입니다([`app/fonts/OFL.txt`](app/fonts/OFL.txt)).
- `data/` 의 인용은 AI 서비스들이 한 말이고, 모은 곳은 GenRank.com입니다. 쓰실 때는 [GenRank.com 이용약관](https://www.genrank.com/terms)을 따르고 출처를 적어 주세요. 키는 저마다 따로 받아야 합니다.
