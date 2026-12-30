"use client";

// 상자 속 — 뜯어도 되는 까닭(법), 돌려보낼 수 있는 날, 켜기 전에 볼 것, 뗀 말, 그리고 결정.

import Link from "next/link";
import { type ReactNode, useState } from "react";
import { BIG } from "@/lib/big";
import { AI, type AiId } from "@/lib/daman/ai";
import type { Box, Quiet, Saying, Seen, View } from "@/lib/daman/box";
import type { Mine } from "@/lib/daman/mine";
import { TOPICS } from "@/lib/daman/topics";
import { addDays, type Day, monthDay, monthDayWeek, nextSunday, weekdayName } from "@/lib/dates";
import { calendar } from "@/lib/ics";
import { type Article, LAW } from "@/lib/law/articles";
import { leftUntil, returnDeadline } from "@/lib/law/deadline";
import { putSaved } from "@/lib/saved";
import { SHOPS } from "@/lib/shops";
import { genrank } from "@/lib/site";
import { TROUBLE } from "@/lib/trouble";
import { alsoText, josa, pastText, quietText, returnLetter, sourceText } from "@/lib/words";
import { useCanShare, useMedia, useSaved, writeSaved } from "./browser";
import { Calendar } from "./Calendar";
import s from "./inside.module.css";
import { OutLink, TopicMark } from "./Marks";
import { Q } from "./Q";
import { Words } from "./Words";

/** 상자 속에 든 것 — 겉에 붙은 명세서가 이 자리로 데려간다 */
export type Part = "law" | "due" | "checks" | "decide";

interface Props {
  box: Box;
  goods: { key: string; name: string };
  checks: Saying[];
  ai: AiId | null;
  /** 붙여 넣은 답 — 있으면 그 답과 견준 것이다 */
  given: Mine | null;
  /** '다만'을 찾지 못한 제품이면 누가 몇 번 권했나 */
  quiet: Quiet | null;
  view: View;
  day: Day | null;
  today: Day | null;
  week: Day;
  /** 받고 7일 안에 돌려보낼 수 있다는 말이 어디에도 없던 답의 수 */
  untold: number | null;
  onShut: () => void;
  onDay: () => void;
}

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener" className={s.out}>
    {children}
    <OutLink />
  </a>
);

/** 앞 문장들의 근거가 되는 조문 — 읽는 것을 끊지 않게 문장 밖에 모아 적는다 */
const Basis = ({ laws }: { laws: Article[] }) => (
  <p className={s.basis}>
    {laws.map((a) => (
      <Out key={a.at} href={a.url}>
        {a.at}
      </Out>
    ))}
  </p>
);

/** 켜기 전에 볼 것 — 제품에 붙은 말부터, 물건 모두에 대한 말까지 */
export const checksOf = (box: Box, common: Saying[]): Saying[] => [...box.checks, ...common.filter((c) => !box.checks.some((b) => b.quote === c.quote))].slice(0, 6);

export const Inside = ({ box, goods, checks, ai, given, quiet, view, day, today, week, untold, onShut, onDay }: Props) => {
  // 두 칸으로 펴지는 넓은 화면(inside.module.css)에서는 고르는 칸을 날짜 밑에 둔다 — 왼쪽이 먼저 끝나 비지 않게
  const wide = useMedia("(min-width: 960px)");
  const decide = <Decide box={box} ai={ai} quiet={quiet} missed={ai !== null && view.stickers.some((x) => x.heard === "never") && view.picked > 0} day={day} week={week} />;
  return (
    <div className={s.box}>
      <header className={s.top}>
        <p>{box.name}</p>
        <button type="button" onClick={onShut}>
          겉면 다시 보기
        </button>
      </header>
      <div className={s.floor}>
        <div className={s.main}>
          <LawSlip />
          <DueDate box={box} day={day} today={today} unsaid={given !== null && !given.back} untold={untold} onDay={onDay} />
          {wide && decide}
        </div>
        <div className={s.side}>
          <Checks box={box} goods={goods} common={checks} />
          {!wide && decide}
          <Said view={view} ai={ai} given={given !== null} quiet={quiet} week={week} />
        </div>
      </div>
    </div>
  );
};

const LawSlip = () => (
  <section id="law" className={s.law}>
    <h2 className={s.fine}>{BIG.fine}</h2>
    <p className={s.point}>법에도 <Q>‘다만’이</Q> 있습니다. 이번 것은 <span className="whole">물건 산 사람</span> 편입니다.</p>
    <figure>
      <blockquote cite={LAW.openIsFine.url}>“{LAW.openIsFine.text}”</blockquote>
      <figcaption>
        <Basis laws={[LAW.openIsFine]} />
      </figcaption>
    </figure>
    <p>물건이 상하면 반품이 막히지만, 속을 보려고 포장을 뜯은 것은 빼 준다는 뜻입니다. ‘뜯으면 반품 <Q>불가’라고</Q> 적혀 있어도, 이 법보다 불리한 약속은 효력이 없습니다.</p>
    <p>막히는 것은 써서 값어치가 뚝 떨어졌을 때입니다. 그러니 뜯어서 보고, 켜기 전에 정하세요.</p>
    <p className={s.small}>온라인이나 전화로 산 물건 이야기입니다. 매장에서 산 것과 개인에게 산 중고는 이 법의 반품 대상이 아닙니다.</p>
    <Basis laws={[LAW.used, LAW.noDeal]} />
  </section>
);

/** unsaid — 붙여 넣은 답에 반품 이야기가 없었다 */
const DueDate = ({ box, day, today, unsaid, untold, onDay }: { box: Box; day: Day | null; today: Day | null; unsaid: boolean; untold: number | null; onDay: () => void }) => {
  const nowhere = untold ? (
    <>
      AI가 제품을 권한{" "}
      <Link href="/how#back" className="whole">
        답 {untold.toLocaleString("ko-KR")}개
      </Link>{" "}
      어디에도
    </>
  ) : null;
  if (!day || !today) {
    return (
      <section id="due" className={`${s.sheet} ${s.due}`}>
        <h2>돌려보낼 수 있는 날</h2>
        <p>받은 날부터 7일입니다.{nowhere && <> {nowhere} 없던 이야기입니다.</>} 받은 날을 고르면 마지막 날을 셈해 드립니다.</p>
        <p className={s.row}>
          <button type="button" className={s.ink} onClick={onDay}>
            받은 날 고르기
          </button>
        </p>
      </section>
    );
  }
  const due = returnDeadline(day);
  const left = leftUntil(due.day, today);
  const again = nextSunday(today);
  const over = left.state === "over";
  const asks = !over && again <= due.day;

  const save = () => {
    const url = new URL(window.location.href);
    url.hash = "";
    const items = [
      ...(asks ? [{ uid: `${box.slug}-${again}@before-open`, day: addDays(again, 1), title: `${box.name}: 새 ‘다만’이 붙었는지 보기`, note: "GenRank.com이 AI들에게 같은 것을 다시 물은 다음 날입니다.", url: url.href }] : []),
      { uid: `${box.slug}-${due.day}@before-open`, day: addDays(due.day, -1), title: `${box.name}: 반품 마감이 내일입니다`, note: `${monthDayWeek(due.day)}까지 판매자에게 알리면 됩니다.`, url: url.href },
    ].filter((i) => i.day >= today);
    const file = new Blob([calendar(items, `${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`)], { type: "text/calendar" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "before-open.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  };

  return (
    <section id="due" className={`${s.sheet} ${s.due}`}>
      <h2>돌려보낼 수 있는 마지막 날</h2>
      <p className={s.day} data-left={left.state}>
        <b>
          {monthDay(due.day)} {weekdayName(due.day)}요일
        </b>
        <span>{over ? "지났습니다" : left.state === "last" ? "오늘까지" : `${left.days}일 남음`}</span>
      </p>
      {over ? (
        <p>7일은 지났어도, 물건이 광고나 계약과 다르면 받은 날부터 석 달 안에는 돌려보낼 수 있습니다. 다르다는 것을 안 날부터는 30일입니다.</p>
      ) : (
        (unsaid || nowhere) && <p>받은 날부터 7일이라는 말은 {unsaid ? "받은 답에" : nowhere} 없었습니다.</p>
      )}
      <Calendar from={day} to={due.day} again={asks ? again : null} today={today} />
      <ul className={s.marks}>
        <li data-mark="from">{monthDay(day)}에 받았으니 그날은 빼고 7일을 셉니다.</li>
        {asks && (
          <li data-mark="again">
            {monthDayWeek(again)}에 GenRank.com이 AI들에게 같은 것을 다시 묻습니다. 새 <Q>‘다만’이</Q> 나오면 <Link href="/my" className="whole">내 상자</Link>에 붙습니다.
          </li>
        )}
        {(!over || due.moved.length > 0) && (
          <li data-mark="to">
            {!over && `${monthDayWeek(due.day)}까지 판매자에게 알리면 됩니다.`}
            {due.moved.length > 0 && ` 7일째인 ${monthDay(due.seventh)}이 ${josa(due.moved[0]!.why, "이라", "라")} ${monthDayWeek(due.day)}까지로 밀립니다.`}
          </li>
        )}
      </ul>
      <Basis laws={[LAW.sevenDays, LAW.firstDay, ...(due.moved.length > 0 ? [LAW.lastDay] : []), ...(over ? [LAW.differs] : [])]} />
      <p className={s.row}>
        {!over && (
          <button type="button" className={s.ink} onClick={save}>
            달력에 넣기
          </button>
        )}
        <button type="button" className={s.line} onClick={onDay}>
          받은 날 바꾸기
        </button>
      </p>
    </section>
  );
};

const Checks = ({ box, goods, common }: { box: Box; goods: { name: string }; common: Saying[] }) => {
  const all = checksOf(box, common);
  if (all.length === 0) return null;
  return (
    <section id="checks" className={`${s.sheet} ${s.checks}`}>
      <h2>켜기 전에 볼 것</h2>
      <p>AI들이 {josa(goods.name, "을", "를")} 권하면서 확인하라고 한 것입니다. 날짜를 누르면 GenRank.com의 그 질문으로 갑니다.</p>
      <ul>
        {all.map((c) => (
          <li key={`${c.ai}${c.quote}`}>
            <label>
              <input type="checkbox" />
              <span>
                “{c.cut ? "… " : ""}
                <Words>{c.quote}</Words>”
              </span>
            </label>
            <Out href={genrank.answers(c.q)}>{sourceText(c.ai, c.week)}</Out>
          </li>
        ))}
      </ul>
    </section>
  );
};

const Said = ({ view, ai, given, quiet, week }: { view: View; ai: AiId | null; given: boolean; quiet: Quiet | null; week: Day }) => {
  const rows: Seen[] = [...view.stickers, ...view.heard];
  if (rows.length === 0 && !quiet) return null;
  const past = pastText(rows.flatMap((seen) => [seen.daman.lead, ...seen.daman.others].map((o) => o.week)), week);
  return (
    <section className={`${s.sheet} ${s.said}`}>
      <h2>{rows.length > 0 ? `붙어 있던 말 ${rows.length}가지` : "붙어 있던 빈칸"}</h2>
      {quiet && (
        <p className={s.quiet}>
          {quietText(quiet)}
          {rows.length > 0 && " 아래는 제품을 가리지 않고 한 말입니다."}
        </p>
      )}
      <ul>
        {rows.map((seen) => (
          <li key={seen.daman.id}>
            <span className={s.stamp}>
              <TopicMark topic={seen.daman.topic} />
              <small>{TOPICS[seen.daman.topic].label}</small>
            </span>
            <div>
              <p className={s.words}>
                “{seen.daman.lead.cut ? "… " : ""}
                <Words>{seen.daman.lead.quote}</Words>”
              </p>
              <p className={s.who}>
                {[seen.daman.lead, ...seen.daman.others.filter((o) => o.ai !== seen.daman.lead.ai)].map((o) => (
                  <Out key={o.ai} href={genrank.answers(o.q)}>
                    {sourceText(o.ai, o.week)}
                  </Out>
                ))}
                {given && <em>{seen.heard === "never" ? "받은 답에 없는 말" : "받은 답에도 있는 말"}</em>}
                {ai && view.picked > 0 && <em>{seen.heard === "never" ? `${AI[ai].name}${AI[ai].josa} 하지 않은 말` : alsoText(seen, ai)}</em>}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className={s.note}>
        AI가 한 말을 글자 그대로 옮겼습니다. 틀릴 수 있고, 제품이 나쁘다는 뜻이 아닙니다.{past && ` ${past}`}
      </p>
    </section>
  );
};

interface DecideProps {
  box: Box;
  ai: AiId | null;
  quiet: Quiet | null;
  /** 물어본 AI 가 빼놓은 말이 있나 */
  missed: boolean;
  day: Day | null;
  week: Day;
}

const Decide = ({ box, ai, quiet, missed, day, week }: DecideProps) => {
  const saved = useSaved();
  const share = useCanShare();
  const phone = useMedia("(pointer: coarse)");
  const mine = saved?.find((b) => b.slug === box.slug);
  const decided = mine?.decided ?? null;
  const [letter, setLetter] = useState<string | null>(null);
  const [told, setTold] = useState("");
  const text = letter ?? returnLetter(box.name, day);

  /** 고른 것을 다시 누르면 고르지 않은 것으로 */
  const decide = (to: "keep" | "back") => {
    setTold("");
    writeSaved((now) => putSaved(now, { slug: box.slug, name: box.name, ai, day, week: mine?.week ?? week, decided: decided === to ? null : to }));
  };
  const copy = async (what: string, done: string) => {
    try {
      await navigator.clipboard.writeText(what);
      setTold(done);
    } catch {
      setTold(TROUBLE.noCopy);
    }
  };
  const send = async () => {
    const url = `${window.location.origin}/b/${box.slug}${ai ? `?ai=${ai}` : ""}`;
    const title = `${box.name}, 뜯기 전에`;
    if (!share) return copy(url, "주소를 복사했습니다.");
    try {
      const why = missed && ai ? `${AI[ai].name}${AI[ai].subject} 빼놓은 ‘다만’이 붙어 있습니다.` : quiet ? `AI ${quietText(quiet)}` : "뜯기 전에 볼 말이 붙어 있습니다.";
      await navigator.share({ title, text: why, url });
    } catch {
      // 보내기를 그만둔 것
    }
  };

  return (
    <section id="decide" className={`${s.sheet} ${s.decide}`}>
      <h2>어떻게 할까요?</h2>
      <div className={s.two}>
        <button type="button" data-to="back" aria-pressed={decided === "back"} onClick={() => decide("back")}>
          돌려보내기
        </button>
        <button type="button" data-to="keep" aria-pressed={decided === "keep"} onClick={() => decide("keep")}>
          그냥 쓰기
        </button>
      </div>
      {/* 고르기 전에도 글에는 들어 있다 — 스크립트가 막힌 브라우저에서도 보낼 글과 주문 목록을 쓸 수 있게 */}
      <div className={s.after} data-after hidden={decided !== "back"}>
        <label>
          판매자에게 보낼 글입니다. 사실과 다른 줄은 고쳐서 보내세요.
          <textarea value={text} rows={9} onChange={(e) => setLetter(e.target.value)} />
        </label>
        <p className={s.row}>
          <button type="button" className={s.ink} onClick={() => copy(text, "글을 복사했습니다. 산 곳의 주문 목록을 열어 까닭 칸에 붙여 넣으세요.")}>
            글 복사하기
          </button>
          {phone && (
            <a className={s.line} href={`sms:?&body=${encodeURIComponent(text)}`}>
              문자로 보내기
            </a>
          )}
        </p>
        <div className={s.shops}>
          <h3>산 곳에서 반품을 신청하세요</h3>
          <p>주문 목록에서 이 물건을 찾아 반품 신청을 누르고, 까닭 칸에 위 글을 붙여 넣으면 됩니다.</p>
          <ul>
            {SHOPS.map((shop) => (
              <li key={shop.name}>
                <a href={phone ? shop.phone : shop.wide} target="_blank" rel="noopener noreferrer" aria-label={`${shop.name} 주문 목록`}>
                  {shop.name}
                  <OutLink />
                </a>
              </li>
            ))}
          </ul>
          <p className={s.small}>다른 곳에서 샀으면 그곳의 주문 목록에서 신청하세요.</p>
        </div>
        <p>반품 배송비는 마음이 바뀐 것이면 산 사람이 내고, 광고나 계약과 다른 물건이면 판매자가 냅니다. 물건을 돌려받은 판매자는 3영업일 안에 돈을 돌려줘야 합니다.</p>
        <Basis laws={[LAW.costMine, LAW.costTheirs, LAW.refund]} />
      </div>
      <div className={s.after} hidden={decided !== "keep"}>
        <p>좋습니다. 이 상자는 내 상자에 두었습니다. 마감 전까지 새 <Q>‘다만’이</Q> 나오면 거기에 붙습니다.</p>
        <p className={s.row}>
          <button type="button" className={s.ink} onClick={send}>
            같은 걸 산 사람에게 보내기
          </button>
          <Link className={s.line} href="/my">
            내 상자 보기
          </Link>
        </p>
      </div>
      <p role="status" className={s.told}>
        {told}
      </p>
    </section>
  );
};
