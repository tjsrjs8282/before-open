# 뜯기 전에

**[before-open.vercel.app](https://before-open.vercel.app)**

AI한테 묻고 산 물건이 도착했을 때, 상자를 뜯기 전에 여는 웹앱입니다.

같은 제품을 권하면서도 어떤 AI는 "다만, 카펫 먼지 흡입은 약합니다"라고 말하고 어떤 AI는 말하지 않습니다. 이 앱은 **내가 물어본 AI가 빼놓은 '다만'** 을 상자에 붙은 경고 스티커로 보여 줍니다. 한 장씩 떼어 보고, 테이프를 가르면 상자 속에 반품할 수 있는 마지막 날과 켜기 전에 볼 것이 나옵니다.

<p>
  <img src="docs/screens/1-outside.jpg" width="24%" alt="택배 상자 겉면. 송장에 제품과 물어본 AI와 받은 날이 적혀 있고, ‘다만’ 스티커가 여섯 장 붙어 있다">
  <img src="docs/screens/2-peel.jpg" width="24%" alt="스티커의 모서리를 잡고 반쯤 뗀 모습. 밑에 다음 스티커가 보인다">
  <img src="docs/screens/3-open.jpg" width="24%" alt="상자 속. ‘뜯어도 됩니다’라고 적힌 종이에 전자상거래법 조문이 있다">
  <img src="docs/screens/5-back.jpg" width="24%" alt="‘돌려보내기’를 누르면 판매자에게 보낼 글이 나오고, 그 밑에 쿠팡 · 네이버 · 11번가 · SSG.COM 주문 목록이 있다">
</p>

자료는 [GenRank.com](https://www.genrank.com)이 일요일마다 AI 여섯 곳(ChatGPT, Claude, Gemini, 네이버 AI 브리핑, 네이버 AI탭, 구글 AI 개요)에 물어 남긴 답입니다. 출처: GenRank.com

## 무엇이 되나

| 화면 | 주소 | 하는 일 |
|---|---|---|
| 상자 | `/`, `/b/[제품]` | 온 물건 · 물어본 AI · 받은 날을 고르면 스티커와 반품 마감이 바뀝니다. 스티커를 떼고 테이프를 가르면 속이 열립니다. 여러 번 권해졌는데 또렷한 '다만'을 찾지 못한 제품에는 빈 스티커가 붙습니다 |
| 물건 목록 | `/k`, `/k/[물건]` | 물건 42가지마다 '다만'이 붙은 제품, 빈칸인 제품, 제품을 가리지 않는 확인할 것. 목록에 없는 제품도 물건 이름으로 상자를 엽니다 |
| 물은 말 | `/q/[질문]` | "물걸레까지 되는 올인원 로봇청소기 추천해 줘"처럼 AI에게 물은 말마다, 여섯 곳이 저마다 무엇을 권했고 그 가운데 몇 개의 '다만'을 빼놓았는지. 물어본 곳에서 온 것을 고르면 그곳이 빼놓은 말부터 붙은 상자가 열립니다([그림](docs/screens/6-question.jpg)) |
| 내 상자 | `/my` | 뜯은 상자가 저절로 쌓이고, 그 뒤 새로 나온 '다만'의 수와 남은 날을 알려 줍니다. 이 브라우저에만 저장합니다 |
| 센 방법 | `/how` | '다만'을 고르는 규칙, 센 숫자, 이 숫자가 말하지 않는 것 |

반품 마감은 전자상거래법 제17조와 민법 제157조 · 제161조대로 셈합니다. 받은 날은 빼고 7일, 마지막 날이 토요일이나 공휴일이면 다음 날로 밀립니다. 대체공휴일도 「관공서의 공휴일에 관한 규정」으로 셈합니다(`lib/law`).

처음 온 사람은 첫 화면에서 스티커를 하나 떼어 보면 됩니다. 가입도 설치도 없습니다.

### 세어 보고 안 것

2026년 12월 20일까지 9주치 답 3,711개에서 셌습니다. 새 주가 담기면 화면의 숫자는 저절로 바뀝니다.

- AI가 제품을 권한 21,463번 가운데 적어도 11,000번은 '다만'이 한마디도 없었습니다.
- 검색 결과 맨 위에 뜨는 답일수록 더했습니다. '다만' 없이 권한 몫이 네이버 AI 브리핑은 84%, 구글 AI 개요는 72%, 나머지 네 곳은 38%에서 53%였습니다.
- 두 곳 이상이 권했고 '다만'이 적힌 제품 362개 가운데 228개에는, 그 말을 하나도 하지 않고 권한 곳이 있었습니다. 그래서 물어본 AI를 고르게 했습니다.

센 방법과 얼마나 맞는지는 `/how` 에 적었습니다.

### 돌려보내기로 했을 때

판매자에게 보낼 글이 받은 날까지 채워져 나옵니다. 복사하고 바로 밑의 쿠팡 · 네이버 · 11번가 · SSG.COM을 누르면 로그인 뒤에 그 쇼핑몰의 주문 목록이 열려, 거기서 반품을 신청하고 글을 붙여 넣습니다. 주소는 하나씩 열어 확인한 것만 적었습니다([`lib/shops.ts`](lib/shops.ts)).

### 안 될 때 보이는 것

말은 모두 [`lib/trouble.ts`](lib/trouble.ts) 한 곳에 있고, 하나씩 정말로 일으켜 화면에 나오는지 보는 시험이 [`e2e/trouble.spec.ts`](e2e/trouble.spec.ts)에 있습니다.

<p>
  <img src="docs/screens/7-slow.jpg" width="24%" alt="물건 목록이 늦게 올 때: “연결이 느립니다. 조금만 더 기다려 주세요.”">
  <img src="docs/screens/8-none.jpg" width="24%" alt="찾는 이름이 없을 때: “‘김치냉장고’에 맞는 제품이 없습니다. 이름을 줄여 보거나, 글자를 지우고 물건 종류에서 골라 보세요.”">
  <img src="docs/screens/9-offline.jpg" width="24%" alt="인터넷이 끊긴 채 다른 상자를 골랐을 때: 맨 위에 “인터넷이 끊겼습니다. 이 화면은 그대로 쓸 수 있습니다.”, 송장 밑에 “인터넷이 끊겼습니다. 연결되면 이 상자를 저절로 가져옵니다.” 앞 상자의 스티커는 흐려져 있다">
</p>

| | 언제 | 화면에 나오는 말 | 코드 |
|---|---|---|---|
| 느린 응답 | 물건 목록이 4초 넘게 안 올 때 | "연결이 느립니다. 조금만 더 기다려 주세요." 20초가 지나면 더 기다리게 두지 않고 '다시 가져오기'를 냅니다 | [`useIndex.ts`](components/useIndex.ts), [`Pickers.tsx`](components/Pickers.tsx) |
| 느린 응답 | 고른 상자가 늦게 올 때 | 송장의 이름이 먼저 바뀌고 "이 상자를 가져오는 중입니다." 앞 상자의 스티커와 칼은 흐려져 눌리지 않습니다 | [`Parcel.tsx`](components/Parcel.tsx) |
| 끊긴 인터넷 | 보고 있는데 끊겼을 때 | "인터넷이 끊겼습니다. 이 화면은 그대로 쓸 수 있습니다." 그사이에 고른 상자는 연결되면 저절로 열립니다 | [`Offline.tsx`](components/Offline.tsx), [`next.config.ts`](next.config.ts) |
| 받기 실패 | 목록 요청이 오류로 끝났을 때 | "물건 목록을 가져오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요."와 '다시 가져오기' | [`useIndex.ts`](components/useIndex.ts), [`Pickers.tsx`](components/Pickers.tsx) |
| API 오류 | GenRank.com API가 오류를 내거나 몫이 끝나 새 답을 아흐레 넘게 못 받았을 때 | "새로 잰 답을 아직 가져오지 못했습니다. 12월 20일에 잰 답까지만 붙어 있습니다." | [`Parcel.tsx`](components/Parcel.tsx), [`MyBoxes.tsx`](components/MyBoxes.tsx), 받는 쪽은 [`client.ts`](lib/genrank/client.ts) |
| 빈 결과 | 찾는 이름이 없을 때 | "'김치냉장고'에 맞는 제품이 없습니다. 이름을 줄여 보거나, 글자를 지우고 물건 종류에서 골라 보세요." | [`Pickers.tsx`](components/Pickers.tsx) |
| 빈 결과 | 목록에 없는 제품이 왔을 때 | '여기 없는 로봇청소기입니다'를 누르면 반품 날짜와 어느 제품에나 붙는 말 | [`Pickers.tsx`](components/Pickers.tsx), [`page-data.ts`](lib/page-data.ts) |
| 빈 결과 | 물어본 AI가 그 제품을 권한 적이 없을 때 | "ChatGPT는 권한 기록이 없어 다른 곳의 말만 붙였습니다" | [`Parcel.tsx`](components/Parcel.tsx) |
| 빈 결과 | 또렷한 '다만'이 없는 제품일 때 | 빈 스티커와 "흠이 없다는 뜻은 아닙니다." | [`Sticker.tsx`](components/Sticker.tsx) |
| 빈 결과 | 뜯은 뒤에 새로 붙은 말이 없을 때 | "12월 20일에 잰 답까지 보니 새로 붙은 말은 없습니다." 찾는 중인 것, 못 찾은 것과 가려 적습니다 | [`MyBoxes.tsx`](components/MyBoxes.tsx) |
| 막힌 브라우저 | 복사나 스크립트가 막혀 있을 때 | 손으로 복사하는 법을 말합니다. 스크립트가 막혔으면 상자 속까지 펴서 보여 줍니다 | [`Inside.tsx`](components/Inside.tsx), [`Parcel.tsx`](components/Parcel.tsx) |
| 멈춤 | 없는 주소일 때, 화면이 멈췄을 때 | 목록으로 가는 길, '다시 해 보기'와 '처음으로' | [`not-found.tsx`](app/not-found.tsx), [`error.tsx`](app/error.tsx), [`global-error.tsx`](app/global-error.tsx) |

### 휴대폰 화면

택배를 뜯는 자리에서 한 손으로 여는 화면이라 휴대폰부터 짰습니다.

| | |
|---|---|
| 차례 | 송장(무엇이 왔나, 어디에 물었나, 언제 받았나), 스티커, 칼. 폭 360부터 셋이 밀지 않고 첫 화면에 다 들어옵니다 |
| 글꼴 | 상자에 크게 찍는 말은 가석 원, 읽을 것은 Gothic A1. 쓰는 글자만 추려 한글 두 굵기가 118KB입니다 |
| 색 | 골판지 `#cba370`, 먹 `#2b1d12`, 종이 `#fbfaf5`, 경고 노랑 `#ffce1b`, 경고 빨강 `#cf2418` |
| 여백 | 겉면은 옆 16, 속은 옆 20에 묶음 사이 40 |
| 글자 | 본문은 15.5에서 17, 곁말과 출처는 13에서 14.5. 가장 작은 것이 12이고 폭 350 아래에서만 11.5입니다 |
| 누르는 곳 | 단추와 목록 줄은 높이 44 이상, 여럿이 붙어 있는 출처는 28 이상 |
| 대비 | 글자와 바탕이 4.5:1 이상, 큰 글자는 3:1 이상 |
| 폭 | 320부터 한 줄로. 600부터 읽을 것을 가운데 540으로 모으고, 1180부터 왼쪽에 송장을 두고 오른쪽에 스티커를 흩어 붙입니다([그림](docs/screens/wide.jpg)) |
| 손 | 스티커는 손가락을 따라 말리고, 조금만 들고 놓으면 도로 붙습니다. 눌러도, 키보드로도 떨어집니다. 뒤로 가기는 상자를 닫습니다 |
| 움직임 | 움직임 줄이기를 켜면 떼고 뜯는 움직임 없이 바로 바뀝니다 |

누르는 크기와 글자 크기와 대비는 [`e2e/touch.spec.ts`](e2e/touch.spec.ts)가 여덟 화면을 폭 320과 390에서 잽니다. 320×568부터 1920×1080까지 열한 크기에서 옆으로 넘치지 않는지, 열 크기에서 송장과 스티커와 칼이 첫 화면에 다 들어오는지는 [`e2e/layout.spec.ts`](e2e/layout.spec.ts)가 봅니다. 꾸밈은 [`app/globals.css`](app/globals.css)와 `components/*.module.css` 에 있습니다.

## 돌리는 법

Node 22.18 이상이 필요합니다.

```bash
npm install
npm run dev        # http://localhost:3060
```

`data/` 에 진짜 자료가 없으면 견본(`fixtures/`)으로 돕니다. 견본은 지어낸 이름과 말이고, 모든 화면 위에 견본이라는 띠가 붙습니다. 견본으로는 운영 배포가 되지 않습니다.

진짜 자료는 API 키가 있어야 받습니다.

```bash
cp .env.example .env.local   # GENRANK_API_KEY= 뒤에 키를 붙여 넣습니다
npm run sync                 # 최근 9주의 답을 .cache/ 에 받습니다. 하루 몫이 끝나면 멈추고, 다음에 이어 받습니다
npm run data                 # 짧은 인용만 뽑아 data/ 에 쓰고, 쓰는 글자만 글꼴에서 추립니다
```

확인하는 법입니다.

```bash
npm run verify               # 타입 · 린트 · 단위 시험
npm run test:e2e             # 운영 빌드를 띄워 화면 시험(설치된 크롬)
npm run shots                # 띄워 둔 앱에서 이 글의 그림을 다시 찍기
```

## 자료가 흐르는 길

```
GenRank.com API  →  .cache/ (답 전문, 저장소에 올리지 않음)
                 →  data/weeks/<주>.json (짧은 인용과 어디서 왔는지)
                 →  data/boxes.json · kinds.json · asked.json · facts.json  →  화면(모두 미리 그림)
```

- 부르는 API(v2): `GET /runs`, `GET /questions/results`, `GET /questions/{slug}/results`. 부르는 곳은 `lib/genrank/client.ts` 하나입니다.
- 답 읽기는 네 파일입니다. `text.ts` 가 답을 제목 · 줄 · 표로 나누고, `pick.ts` 가 문장 하나가 '다만'인지 가리고, `notes.ts` 와 `who.ts` 가 그 말이 어느 제품 이야기인지 따라갑니다(모두 `lib/daman`). 글을 새로 쓰지 않습니다. "A보다 시끄럽다"는 말은 A에 붙이지 않고, 누구 이야기인지 또렷하지 않으면 버립니다.
- `lib/daman/merge.ts` 가 주와 AI를 합쳐, 같은 이야기는 한 장으로 묶고 누가 언제 말했는지 적습니다.
- 새 주는 [`weekly.yml`](.github/workflows/weekly.yml)이 아침저녁으로 봅니다. `GET /runs` 로 다 잰 주를 묻고(`lib/genrank/plan.ts` 의 `doneWeeks`), 저장해 두지 않은 답만 받아(`planSync`) 다시 뽑은 `data/` 를 커밋하면 새 화면이 배포됩니다. 새것이 없으면 API를 한 번만 부르고 끝납니다. 저장소 비밀값 `GENRANK_API_KEY` 가 있어야 돕니다.
- 새 답을 아흐레 넘게 못 가져오면 화면이 그렇다고 적습니다.

## 어디에 있나

| 하는 일 | 코드 |
|---|---|
| 물어본 AI가 이 말을 했는지 가르기 | `lib/daman/box.ts` 의 `viewFor` |
| 같은 이야기인지 가르기 | `lib/daman/topics.ts` (이야기 갈래), `lib/daman/alike.ts` (겹치는 낱말) |
| 곳마다 '다만' 없이 권한 몫 | `lib/silence.ts` |
| 스티커 떼기 | `lib/peel.ts` (접히는 모양 셈), `components/peeler.ts` (손을 따라가기) |
| 테이프 가르고 뚜껑 열기 | `components/Tape.tsx`, `components/flaps.ts` |
| 반품 마감과 대체공휴일 | `lib/law/deadline.ts`, `lib/law/holidays.ts` |
| 마감과 다시 볼 날을 달력에 넣기 | `lib/ics.ts` |
| 뜯은 상자를 쌓고 새 '다만' 세기 | `lib/saved.ts`, `components/MyBoxes.tsx` |
| 물은 말마다 AI들이 권한 것 | `lib/daman/asked.ts`, `app/q/[slug]` |
| 판매자에게 보낼 글과 산 곳의 주문 목록 | `lib/words.ts` 의 `returnLetter`, `lib/shops.ts` |
| 느릴 때 · 끊겼을 때 · 비었을 때 · 오류일 때의 말 | `lib/trouble.ts` |
| 제품 · 물건 · 물은 말마다 제목 · 설명 · 공유 그림 | `app/b/[slug]`, `app/k/[key]`, `app/q/[slug]`, `lib/og.tsx` |
| 인용 옆의 GenRank.com 링크와 잰 날 | `lib/site.ts` 의 `genrank`, `lib/words.ts` 의 `sourceText` |

## 지키는 것

- API 키는 자료를 받는 스크립트만 읽습니다. 화면과 브라우저 코드에는 들어가지 않습니다(`tests/rules.test.ts`).
- 답 전문은 저장소에도 화면에도 싣지 않습니다. 인용마다 GenRank.com의 그 질문으로 가는 링크와 잰 날을 붙입니다.
- 브라우저는 이 서버하고만 통신합니다. 방문자를 세거나 따라다니지 않습니다.
- 제품이 좋다 나쁘다를 매기지 않습니다. 브랜드 이름은 글자로만 적고 로고를 쓰지 않습니다.
- 법률 상담이 아닙니다. 조문은 `lib/law/articles.ts` 에 글자 그대로 있고, 화면에서 국가법령정보센터로 이어집니다.

## 빌려 쓴 것

- 자료: [GenRank.com](https://www.genrank.com)
- 글꼴: 가석 원, Gothic A1, 나눔고딕코딩. 모두 SIL Open Font License 1.1이고, `@fontsource` 꾸러미에서 쓰는 글자만 추렸습니다. 저작권 표시와 전문은 [`app/fonts/OFL.txt`](app/fonts/OFL.txt)에 있습니다
- 틀: Next.js 16, React 19
- 골판지 결은 `scripts/kraft.ts` 가 셈으로 그린 것이고, 그림 표시와 스티커는 이 저장소에서 새로 그렸습니다. 사진 · 음악 · 남의 그림은 없습니다.
- 설계 · 코드 · 시험 · 글을 Claude Code(Claude Opus 5.6)와 함께 만들었습니다. 앱이 도는 동안에는 AI를 부르지 않습니다.

## 라이선스

코드는 [MIT](LICENSE)입니다. 가져다 고쳐 쓰셔도 됩니다. 두 가지는 MIT에 들지 않습니다.

- 글꼴은 SIL Open Font License 1.1입니다([`app/fonts/OFL.txt`](app/fonts/OFL.txt)).
- `data/` 의 인용은 AI 서비스들이 한 말이고, 모은 곳은 GenRank.com입니다. 쓰실 때는 [GenRank.com 이용약관](https://www.genrank.com/terms)을 따르고 출처를 적어 주세요. 키는 저마다 따로 받아야 합니다.
