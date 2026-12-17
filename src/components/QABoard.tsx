/**
 * 스터디 저장소에 남긴 질문과 답변을 주제별로 모아 보여 줍니다.
 * 누르면 왼쪽에 원래 질문, 오른쪽에 내 답변을 나란히 펼쳐 어떤 고민에 어떻게 답했는지 한눈에 보이게 합니다.
 * 다른 스터디원의 이름은 싣지 않습니다.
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

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const shortTitle = (s: string) => s.replace(/^\s*\[[^\]]*\]\s*/, '').trim();
type Props = { file: string; title: string; note?: string; repo: string; topics: { id: string; title: string }[] };

export default async function QABoard({ file, title, note, repo, topics }: Props) {
  const entries = readEmbedJson<Entry[]>(`${file}.json`) ?? [];
  const rendered = await Promise.all(
    entries.map(async (e) => {
      const answer = (await renderMarkdown(e.body, { headingIds: false })).html;
      const question = e.question ? (await renderMarkdown(e.question, { headingIds: false })).html : '';
      const title = esc(shortTitle(e.issueTitle));
      // 내가 올린 질문은 질문 한 칸, 내가 단 답변은 질문과 답변 두 칸으로 나눠 보여 줍니다.
      const html =
        e.kind === 'asked'
          ? `<div class="qa-split is-single"><section class="qa-pane is-q is-mine"><p class="qa-pane-label"><span class="qa-badge">Q</span>내가 올린 질문</p><h4 class="qa-pane-title">${title}</h4>${answer}<p class="qa-pane-foot">스터디원 ${e.replies ?? 0}명이 이 질문에 답했습니다. 토론은 GitHub에서 이어 볼 수 있습니다.</p></section></div>`
          : `<div class="qa-split"><section class="qa-pane is-q"><p class="qa-pane-label"><span class="qa-badge">Q</span>${e.questionByMe ? '내가 올린 질문' : '스터디원이 올린 질문'}</p><h4 class="qa-pane-title">${title}</h4>${question}</section><section class="qa-pane is-a is-mine"><p class="qa-pane-label"><span class="qa-badge">A</span>내가 단 답변</p>${answer}</section></div>`;
      return { ...e, html, title: shortTitle(e.issueTitle) };
    }),
  );
  const asked = entries.filter((e) => e.kind === 'asked').length;
  const answered = entries.length - asked;
  const fmt = (d: string) => d.replaceAll('-', '.');
  return (
    <div className="qa">
      <div className="qa-head" data-reveal="">
        <div>
          <h3>{title}</h3>
          {note && <p className="muted">{note}</p>}
        </div>
        <p className="count mono">
          질문 {asked} / 답변 {answered}
        </p>
      </div>
      <div className="cols">
        {topics.map((t, ti) => {
          const list = rendered.filter((e) => e.topic === t.id);
          return (
            <section key={t.id} className="col" data-reveal="" style={vars({ '--d': ti })}>
              <p className="col-title">{t.title}</p>
              {(['asked', 'answered'] as const).map((kind) => {
                const items = list.filter((e) => e.kind === kind);
                if (items.length === 0) return null;
                return (
                  <div key={kind} className="group">
                    <p className="group-label">{kind === 'asked' ? '내가 올린 질문' : '내가 답한 질문'}</p>
                    <ul>
                      {items.map((e, i) => (
                        <li key={e.url}>
                          <ViewTrigger
                            uid={`${file}-${t.id}-${kind}-${i}`}
                            html={e.html}
                            href={e.url}
                            eyebrow={kind === 'asked' ? '내가 올린 질문' : '내가 단 답변'}
                            title={e.title}
                            byline={`${fmt(e.date)} / ${repo}`}
                            note={kind === 'asked' ? '스터디원들에게 던진 질문입니다. 왜 이 질문을 골랐는지까지 함께 적어 두었습니다.' : '왼쪽은 스터디에서 나온 질문, 오른쪽은 그 질문에 남긴 내 답변입니다.'}
                            wide
                          >
                            <span className="qa-row">
                              <span className={`qa-kind ${kind}`} aria-hidden="true">
                                {kind === 'asked' ? 'Q' : 'A'}
                              </span>
                              <span className="qa-text">
                                <span className="item mono">{e.label.split(' ').slice(0, 2).join(' ')}</span>
                                <span className="q">{e.label.split(' ').slice(2).join(' ')}</span>
                                {kind === 'answered' && <span className="from">{e.title}</span>}
                              </span>
                              <span className="open" aria-hidden="true">
                                +
                              </span>
                            </span>
                          </ViewTrigger>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
    </div>
  );
}
