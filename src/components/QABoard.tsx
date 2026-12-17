/**
 * 스터디 저장소에 남긴 질문과 답변을 주제별로 모아 보여 줍니다.
 * 원문은 빌드할 때 함께 들어가 있어, 누르면 이 페이지 안에서 바로 읽을 수 있습니다.
 */
import ViewTrigger from './ViewTrigger';
import { renderMarkdown } from '@/lib/markdown';
import { readEmbedJson } from '@/lib/activity';
import { vars } from '@/lib/css';
import '@/styles/qa.css';

type Entry = { kind: 'asked' | 'answered'; topic: string; label: string; issueTitle: string; url: string; date: string; body: string };
type Props = { file: string; title: string; note?: string; repo: string; topics: { id: string; title: string }[] };

export default async function QABoard({ file, title, note, repo, topics }: Props) {
  const entries = readEmbedJson<Entry[]>(`${file}.json`) ?? [];
  const rendered = await Promise.all(entries.map(async (e) => ({ ...e, html: (await renderMarkdown(e.body)).html })));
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
                            title={e.issueTitle}
                            byline={`${fmt(e.date)} / ${repo}`}
                            note={kind === 'asked' ? '스터디원들에게 던진 질문입니다. 답변 토론은 GitHub에서 이어 볼 수 있습니다.' : '스터디 토론에서 남긴 답변입니다.'}
                          >
                            <span className="qa-row">
                              <span className="item mono">{e.label.split(' ').slice(0, 2).join(' ')}</span>
                              <span className="q">{e.label.split(' ').slice(2).join(' ')}</span>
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
