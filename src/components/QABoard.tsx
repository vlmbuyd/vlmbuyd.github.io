/**
 * 스터디 저장소에 남긴 질문과 답변을 주제별 카드로 모아 보여 줍니다.
 * 카드를 누르면 원래 질문과 내 답변을 나란히 펼쳐, 어떤 고민에 어떻게 답했는지 한눈에 보이게 합니다.
 * 다른 스터디원의 이름과 책의 아이템 번호는 싣지 않습니다.
 */
import ViewTrigger from './ViewTrigger';
import { renderMarkdown } from '@/lib/markdown';
import { readEmbedJson } from '@/lib/activity';
import { vars } from '@/lib/css';
import '@/styles/qa.css';

type Entry = {
  kind: 'asked' | 'answered';
  topic: string;
  label: string;
  issueTitle: string;
  url: string;
  date: string;
  body: string;
  question?: string;
  questionByMe?: boolean;
  replies?: number;
};

type Chapter = { title: string; from?: number; to?: number };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** "[item 3] 질문" 에서 앞의 아이템 표기를 뗍니다. */
const shortTitle = (s: string) => s.replace(/^\s*\[[^\]]*\]\s*/, '').trim();
/** 본문 제목의 "아이템 3." 같은 번호를 떼어 책을 모르는 사람도 읽기 쉽게 합니다. */
const stripItem = (md: string) => md.replace(/^(#{1,6}\s*)(?:아이템|item)\s*\d+\s*[.:)]?\s*/gim, '$1');
const itemNo = (s: string) => Number(/\[\s*item\s*(\d+)/i.exec(s)?.[1] ?? NaN);
const fmt = (d: string) => d.replaceAll('-', '.');

type Props = {
  file: string;
  title: string;
  note?: string;
  repo: string;
  topics: { id: string; title: string; note?: string }[];
  /** 아이템 번호 대신 보여 줄 장 이름을 찾을 때 씁니다. */
  chapters?: Chapter[];
  id?: string;
};

export default async function QABoard({ file, title, note, repo, topics, chapters = [], id }: Props) {
  const entries = readEmbedJson<Entry[]>(`${file}.json`) ?? [];
  const chapterOf = (n: number) => {
    const c = chapters.find((x) => x.from !== undefined && x.to !== undefined && n >= x.from && n <= x.to);
    return c ? c.title.replace(/^\d+장\s*/, '') : undefined;
  };
  const rendered = await Promise.all(
    entries.map(async (e) => {
      const answer = (await renderMarkdown(stripItem(e.body), { headingIds: false })).html;
      const question = e.question ? (await renderMarkdown(stripItem(e.question), { headingIds: false })).html : '';
      const t = esc(shortTitle(e.issueTitle));
      // 내가 올린 질문은 질문 한 칸, 내가 단 답변은 질문과 답변 두 칸으로 나눠 보여 줍니다.
      const html =
        e.kind === 'asked'
          ? `<div class="qa-split is-single"><section class="qa-pane is-q is-mine"><p class="qa-pane-label"><span class="qa-badge">Q</span>내가 올린 질문</p><h4 class="qa-pane-title">${t}</h4>${answer}<p class="qa-pane-foot">스터디원 ${e.replies ?? 0}명이 이 질문에 답했습니다. 토론은 GitHub에서 이어 볼 수 있습니다.</p></section></div>`
          : `<div class="qa-split"><section class="qa-pane is-q"><p class="qa-pane-label"><span class="qa-badge">Q</span>${e.questionByMe ? '내가 올린 질문' : '스터디원이 올린 질문'}</p><h4 class="qa-pane-title">${t}</h4>${question}</section><section class="qa-pane is-a is-mine"><p class="qa-pane-label"><span class="qa-badge">A</span>내가 단 답변</p>${answer}</section></div>`;
      return { ...e, html, title: shortTitle(e.issueTitle), chapter: chapterOf(itemNo(e.issueTitle)) };
    }),
  );
  const asked = entries.filter((e) => e.kind === 'asked').length;
  const answered = entries.length - asked;
  return (
    <div className="qa" id={id}>
      <div className="qa-head" data-reveal="">
        <div>
          <h3>{title}</h3>
          {note && <p className="muted">{note}</p>}
        </div>
        <p className="qa-count" aria-label={`올린 질문 ${asked}개, 단 답변 ${answered}개`}>
          <span>
            <b className="mono">{asked}</b>올린 질문
          </span>
          <span>
            <b className="mono">{answered}</b>단 답변
          </span>
        </p>
      </div>
      {topics.map((t, ti) => {
        // 내가 올린 질문을 먼저, 그다음 내가 답한 질문을 날짜순으로 둡니다.
        const list = rendered
          .filter((e) => e.topic === t.id)
          .sort((a, b) => (a.kind === b.kind ? a.date.localeCompare(b.date) : a.kind === 'asked' ? -1 : 1));
        if (list.length === 0) return null;
        return (
          <section key={t.id} className="qa-topic" data-reveal="" style={vars({ '--d': ti })}>
            <header className="qa-topic-head">
              <span className="qa-topic-no mono">{String(ti + 1).padStart(2, '0')}</span>
              <h4>{t.title}</h4>
              <span className="qa-topic-count mono">{list.length}</span>
            </header>
            <ul className="qa-cards">
              {list.map((e, i) => (
                <li key={e.url}>
                  <ViewTrigger
                    uid={`${file}-${t.id}-${i}`}
                    html={e.html}
                    href={e.url}
                    eyebrow={e.kind === 'asked' ? '내가 올린 질문' : '내가 단 답변'}
                    title={e.title}
                    byline={`${fmt(e.date)} / ${repo}`}
                    note={e.kind === 'asked' ? '스터디원들에게 던진 질문입니다. 왜 이 질문을 골랐는지까지 함께 적어 두었습니다.' : '스터디에서 나온 질문과, 그 질문에 남긴 내 답변입니다.'}
                    wide
                  >
                    <span className={`qa-card is-${e.kind}`}>
                      <span className="qa-card-top">
                        <span className="qa-tag">{e.kind === 'asked' ? '내가 올린 질문' : '내가 단 답변'}</span>
                        {e.chapter && <span className="qa-chapter">{e.chapter}</span>}
                      </span>
                      <span className="qa-card-q">{e.title}</span>
                      <span className="qa-card-foot mono">
                        <span>{fmt(e.date)}</span>
                        {e.kind === 'asked' && <span>답변 {e.replies ?? 0}</span>}
                        <span className="qa-open" aria-hidden="true">
                          펼치기 +
                        </span>
                      </span>
                    </span>
                  </ViewTrigger>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
