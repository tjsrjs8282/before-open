// 반품은 산 곳의 주문 목록에서 신청한다. 로그인하면 바로 그 목록이 열리는 주소만 적는다.
// 2026-12-25 에 하나씩 열어 로그인 화면이 이 주소로 되돌려 보내는 것을 확인했다. 확인하지 못한 곳은 넣지 않았다.

export interface Shop {
  name: string;
  phone: string;
  wide: string;
}

const same = (name: string, url: string): Shop => ({ name, phone: url, wide: url });

export const SHOPS: readonly Shop[] = [
  { name: "쿠팡", phone: "https://mc.coupang.com/ssr/mobile/order/list", wide: "https://mc.coupang.com/ssr/desktop/order/list" },
  same("네이버", "https://orders.pay.naver.com/orders"),
  same("11번가", "https://buy.11st.co.kr/my11st/order/OrderList.tmall"),
  same("SSG.COM", "https://pay.ssg.com/myssg/orderInfo.ssg"),
];
