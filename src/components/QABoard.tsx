/**
 * 스터디 저장소에 남긴 질문과 답변을 카드로 모아 보여 줍니다.
 * 카드를 누르면 원래 질문과 내 답변을 나란히 펼치고, 창 안에서 다른 질문으로 바로 넘어갈 수 있습니다.
 * 다른 스터디원의 이름과 책의 아이템 번호는 싣지 않습니다.
 */
import ViewTrigger from './ViewTrigger';
import { lineBreaks } from './Lines';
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

export type QAItem = Entry & {
  html: string;
  title: string;
  /** 질문이 다룬 아이템 번호. 장을 찾고 같은 장 안에서 순서를 정할 때 씁니다. */
  item: number;
  /** chapters 안에서의 순서. 어느 장에도 들지 않으면 -1 */
  chapter: number;
};

export type Thread = {
  file: string;
  title: string;
  note?: string;
  repo: string;
  topics: { id: string; title: string; note?: string }[];
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/`([^`]+)`/g, '<code>$1</code>');
/** 카드 제목의 백틱 용어를 코드 서식으로 바꿉니다. 글자는 그대로 둡니다. */
const Title = ({ text }: { text: string }) => (
  <>{text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}</>
);
/** "[item 3] 질문" 에서 앞의 아이템 표기를 뗍니다. */
const shortTitle = (s: string) => s.replace(/^\s*\[[^\]]*\]\s*/, '').trim();
/** 본문 제목의 "아이템 3." 같은 번호를 떼어 책을 모르는 사람도 읽기 쉽게 합니다. */
const stripItem = (md: string) => md.replace(/^(#{1,6}\s*)(?:아이템|item)\s*\d+\s*[.:)]?\s*/gim, '$1');
const itemNo = (s: string) => Number(/\[\s*item\s*(\d+)/i.exec(s)?.[1] ?? NaN);

const github = (href: string, label: string) =>
  `<a class="qa-gh" href="${href}" target="_blank" rel="noopener" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><g filter="url(#pencil)" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.6 C17.3 2.5 21.5 6.7 21.4 12 C21.3 17.3 17.2 21.4 12 21.4 C6.7 21.5 2.6 17.3 2.6 12 C2.5 6.8 6.8 2.7 12 2.6 Z"/><path d="M9.6 20.8 L9.6 18.4 C7.4 18.8 6.6 17.6 6 16.6 M14.4 20.8 L14.4 17.8 C14.4 17 14.2 16.4 13.8 16 C16 15.6 17.6 14.4 17.4 11.6 C17.4 10.6 17 9.8 16.4 9.2 C16.6 8.2 16.5 7.4 16.2 6.8 C15.4 6.8 14.6 7.2 13.8 7.8 C12.6 7.5 11.4 7.5 10.2 7.8 C9.4 7.2 8.6 6.8 7.8 6.8 C7.5 7.4 7.4 8.2 7.6 9.2 C7 9.8 6.6 10.6 6.6 11.6 C6.4 14.4 8 15.6 10.2 16 C9.9 16.3 9.7 16.8 9.6 17.4"/></g></svg></a>`;

/** 스터디 기록을 읽어 질문과 답변을 창에 넣을 HTML 로 만듭니다. */
export async function loadThread(file: string, chapters: Chapter[] = []): Promise<QAItem[]> {
  const entries = readEmbedJson<Entry[]>(`${file}.json`) ?? [];
  const chapterOf = (n: number) => chapters.findIndex((x) => x.from !== undefined && x.to !== undefined && n >= x.from && n <= x.to);
  return Promise.all(
    entries.map(async (e) => {
      const answer = (await renderMarkdown(stripItem(e.body), { headingIds: false })).html;
      const question = e.question ? (await renderMarkdown(stripItem(e.question), { headingIds: false })).html : '';
      const t = esc(shortTitle(e.issueTitle));
      // 내가 올린 질문은 질문 한 칸, 내가 단 답변은 질문과 답변 두 칸으로 나눠 보여 줍니다.
      const html =
        e.kind === 'asked'
          ? `<div class="qa-split is-single"><section class="qa-pane is-q is-mine"><p class="qa-pane-label"><span class="qa-badge">Q</span>내가 올린 질문</p><h4 class="qa-pane-title">${t}</h4>${answer}<p class="qa-pane-foot"><span>스터디원 ${e.replies ?? 0}명이 이 질문에 답했습니다.</span>${github(e.url, 'GitHub에서 답변 보기')}</p></section></div>`
          : `<div class="qa-split"><section class="qa-pane is-q"><p class="qa-pane-label"><span class="qa-badge">Q</span>${e.questionByMe ? '내가 올린 질문' : '스터디원이 올린 질문'}</p><h4 class="qa-pane-title">${t}</h4>${question}</section><section class="qa-pane is-a is-mine"><p class="qa-pane-label"><span class="qa-badge">A</span>내가 단 답변</p>${answer}</section></div>`;
      const item = itemNo(e.issueTitle);
      return { ...e, html, title: shortTitle(e.issueTitle), item, chapter: chapterOf(item) };
    }),
  );
}

/** 내가 올린 질문을 먼저, 그다음 책의 순서대로 둡니다. */
export const byBookOrder = (a: QAItem, b: QAItem) =>
  a.kind === b.kind ? (a.item || 0) - (b.item || 0) || a.date.localeCompare(b.date) : a.kind === 'asked' ? -1 : 1;

/** 질문 카드 목록. group 이 같은 카드끼리는 창 안에서 이전, 다음으로 이어 봅니다. */
export function QACards({ items, group, section }: { items: QAItem[]; group: string; section?: string }) {
  return (
    <ul className="qa-cards">
      {items.map((e) => (
        <li key={e.url + e.kind}>
          <ViewTrigger
            uid={`${group}-${e.kind}-${e.url.split('/').pop()?.replace(/[^\w-]/g, '-')}`}
            html={e.html}
            href={e.url}
            eyebrow={section}
            title={e.title}
            group={group}
            mine={e.kind === 'asked'}
            iconLinks
            wide
          >
            <span className={`qa-card is-${e.kind}`}>
              <span className="qa-card-q">
                <Title text={e.title} />
              </span>
              <span className="qa-open" aria-hidden="true">
                <svg className="qa-go" viewBox="0 0 20 20">
                  <path d="M4 10.2 L15.4 9.8 M11 5.6 L15.6 9.9 L11.2 14.4" />
                </svg>
                <svg className="qa-seen" viewBox="0 0 20 20">
                  <path d="M4.4 10.6 L8.2 14.2 L15.6 5.8" />
                </svg>
              </span>
              {e.kind === 'asked' && (
                <span className="qa-card-foot">
                  <span className="qa-tag">내가 올린 질문</span>
                  <span>답변 {e.replies ?? 0}</span>
                </span>
              )}
              <span className="qa-last">방금 본 질문</span>
            </span>
          </ViewTrigger>
        </li>
      ))}
    </ul>
  );
}

type Props = Thread & {
  field?: string;
  /** 아이템 번호로 장을 찾을 때 씁니다. */
  chapters?: Chapter[];
  id?: string;
};

/** 주제별로 묶어 한곳에 보여 주는 판. 장으로 나눌 수 없는 활동 페이지에서 씁니다. */
export default async function QABoard({ file, title, note, topics, chapters = [], id, field }: Props) {
  const rendered = await loadThread(file, chapters);
  const asked = rendered.filter((e) => e.kind === 'asked').length;
  const answered = rendered.length - asked;
  return (
    <div className="qa" id={id}>
      <div className="qa-head" data-reveal="">
        <div>
          <h3 data-page-field={field && field + '.title'}>{title}</h3>
          {note && <p className="muted" data-page-field={field && field + '.note'}>{field ? lineBreaks(note) : note}</p>}
        </div>
        <QACount asked={asked} answered={answered} />
      </div>
      {topics.map((t, ti) => {
        const list = rendered.filter((e) => e.topic === t.id).sort(byBookOrder);
        if (list.length === 0) return null;
        return (
          <section key={t.id} className="qa-topic" data-reveal="" style={vars({ '--d': ti })}>
            <header className="qa-topic-head">
              <span className="qa-topic-no mono">{String(ti + 1).padStart(2, '0')}</span>
              <h4>{t.title}</h4>
              <span className="qa-topic-count mono">{list.length}</span>
            </header>
            <QACards items={list} group={file} section={t.title} />
          </section>
        );
      })}
    </div>
  );
}

export function QACount({ asked, answered, notes }: { asked: number; answered: number; notes?: number }) {
  const label = [notes !== undefined && `정리 노트 ${notes}편`, `올린 질문 ${asked}개`, `단 답변 ${answered}개`].filter(Boolean).join(', ');
  return (
    <p className="qa-count" aria-label={label}>
      {notes !== undefined && (
        <span>
          <b className="mono">{notes}</b>정리 노트
        </span>
      )}
      <span>
        <b className="mono">{asked}</b>올린 질문
      </span>
      <span>
        <b className="mono">{answered}</b>단 답변
      </span>
    </p>
  );
}
