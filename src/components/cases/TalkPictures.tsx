/**
 * 논의 기록의 그림. 팀만 아는 말(주제별 문서, A/B 테스트, 다시 뜬 안내)이 무엇인지 글을 읽기 전에 눈으로 먼저 알게 합니다.
 * 내용은 content/projects 의 talks.pictures 에만 있고, 여기서는 연필 결로 그리기만 합니다. 프로젝트 페이지, 회사별 페이지, PDF 가 함께 씁니다.
 * 그림 안의 글자는 이미지가 아니라 진짜 글자라 좁은 화면에서도 작아지지 않습니다. 스크립트 없이 그려서 PDF 에도 그대로 나옵니다.
 */
import clsx from 'clsx';
import { rng } from '@ds/visuals/hash';
import type { ProjectTalk } from '@/lib/content';
import { vars } from '@/lib/css';
import { photoSize } from '@/lib/markdown';
import s from './TalkPictures.module.css';

type Picture = ProjectTalk['pictures'][number];
type Of<K extends Picture['kind']> = Extract<Picture, { kind: K }>;

const TINTS = ['blue', 'ochre', 'sage'] as const;
const tint = (n?: number) => (n ? vars({ '--tint': `var(--pencil-${TINTS[(n - 1) % TINTS.length]})` }) : undefined);

function Name({ children, note }: { children: string; note?: string }) {
  return (
    <p className={s.name}>
      <strong>{children}</strong>
      {note && <span>{note}</span>}
    </p>
  );
}

/** 글자 대신 그은 줄. 문서가 길고 짧은 것만 보여 줍니다. */
function Lines({ count, seed }: { count: number; seed: string }) {
  const r = rng(seed);
  return (
    <span className={s.lines}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={vars({ '--w': `${Math.round(i === count - 1 ? 45 + r() * 20 : 78 + r() * 22)}%` })} />
      ))}
    </span>
  );
}

function Papers({ p }: { p: Of<'papers'> }) {
  return (
    <div className={s.two}>
      <div>
        <Name note={p.whole.note}>{p.whole.name}</Name>
        <div className={s.sheet}>
          <b>{p.whole.title}</b>
          <ul className={s.minutes}>
            {p.whole.lines.map((l) => (
              <li key={l.time} style={tint(l.topic)} data-topic={l.topic}>
                <time>{l.time}</time>
                <span>{l.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div>
        <Name note={p.topics.note}>{p.topics.name}</Name>
        <ul className={s.topics}>
          {p.topics.items.map((x, i) => (
            <li key={x.title} className={s.sheet} style={tint(i + 1)}>
              <b>{x.title}</b>
              <span>{x.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** 낱장 하나는 14 x 18. 줄마다 열두 장까지 놓고, 손으로 흩어 놓은 듯 조금씩 비틉니다. */
function Heap({ count }: { count: number }) {
  const r = rng(`heap:${count}`);
  const cols = 9;
  const rows = Math.ceil(count / cols);
  return (
    <svg className={s.heap} viewBox={`0 0 ${cols * 24 + 8} ${rows * 29 + 6}`}>
      <g filter="url(#pencil-fine)">
        {Array.from({ length: count }, (_, i) => {
          const x = 8 + (i % cols) * 24 + (r() - 0.5) * 6;
          const y = 6 + Math.floor(i / cols) * 29 + (r() - 0.5) * 5;
          return (
            <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((r() - 0.5) * 22).toFixed(1)} 8 10)`}>
              <path className={s.leaf} d="M0 0L16 0.4L15.7 20.6L0.3 20Z" />
              <path d="M3.4 5.6L12.4 5.8M3.4 9.6L11.6 9.8M3.4 13.6L8.6 13.7" />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function Pile({ p }: { p: Of<'pile'> }) {
  const n = p.after.items.length;
  return (
    <div className={s.two}>
      <div>
        <Name>{p.before.name}</Name>
        <Heap count={p.before.count} />
        <p className={s.note}>{p.before.note}</p>
      </div>
      <div>
        <Name>{p.after.name}</Name>
        <div className={s.linked}>
          <div className={s.sheet}>
            <b>{p.after.root}</b>
            <Lines count={6} seed="root" />
          </div>
          <svg viewBox="0 0 60 120" preserveAspectRatio="none">
            {p.after.items.map((_, i) => {
              const y = (120 / n) * (i + 0.5);
              return <path key={i} d={`M2 60C26 ${60 + i} 30 ${y.toFixed(1)} 58 ${y.toFixed(1)}`} />;
            })}
          </svg>
          <ul>
            {p.after.items.map((x, i) => (
              <li key={i} className={s.sheet} style={tint(i + 1)}>
                <b>{x}</b>
                <Lines count={1} seed={`item${i}`} />
              </li>
            ))}
          </ul>
        </div>
        <p className={s.note}>{p.after.note}</p>
      </div>
    </div>
  );
}

function Dots({ total, on = total }: { total: number; on?: number }) {
  return (
    <span className={s.dots}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} data-on={i < on || undefined} />
      ))}
    </span>
  );
}

function Split({ p }: { p: Of<'split'> }) {
  const total = p.groups.reduce((sum, g) => sum + g.count, 0);
  return (
    <>
      <div className={s.all}>
        <Name>{p.all}</Name>
        <Dots total={total} />
      </div>
      <svg className={s.fork} viewBox="0 0 200 34" preserveAspectRatio="none">
        <path d="M100 2C99 18 52 10 50 31M100 2C101 18 148 10 150 31" />
      </svg>
      <div className={s.halves}>
        {p.groups.map((g, i) => (
          <div key={g.name} className={s.sheet} style={tint(i + 1)}>
            <b>{g.name}</b>
            <Lines count={g.lines} seed={g.name} />
            <strong>{g.count}개</strong>
            <Dots total={g.count} />
          </div>
        ))}
      </div>
      <p className={s.note}>{p.note}</p>
    </>
  );
}

function Formats({ p }: { p: Of<'formats'> }) {
  return (
    <>
      <div className={clsx(s.two, s.formats)}>
        {p.items.map((x) => (
          <div key={x.name}>
            <Name note={x.note}>{x.name}</Name>
            <dl className={s.sheet}>
              {x.parts.map((v) => (
                <div key={v.head}>
                  <dt>{v.head}</dt>
                  <dd>{v.text}</dd>
                </div>
              ))}
            </dl>
            <p className={s.picked}>
              <Dots total={x.count} />
              <strong>{x.label}</strong>
            </p>
          </div>
        ))}
      </div>
      <p className={s.note}>{p.note}</p>
    </>
  );
}

function Steps({ p }: { p: Of<'steps'> }) {
  return (
    <ol className={s.steps}>
      {p.steps.map((x) => (
        <li key={x.by} data-mark={x.mark || undefined}>
          <b>{x.by}</b>
          <span>{x.text}</span>
        </li>
      ))}
    </ol>
  );
}

function Notices({ p }: { p: Of<'notices'> }) {
  return (
    <div className={s.two}>
      {p.items.map((x) => (
        <div key={x.name} className={s.notice}>
          <Name>{x.name}</Name>
          <div className={s.sheet}>
            <b>{x.title}</b>
            <span>{x.text}</span>
            {x.buttons.length > 0 && (
              <span className={s.buttons}>
                {x.buttons.map((b, i) => (
                  <i key={b} data-main={i === x.buttons.length - 1 || undefined}>
                    {b}
                  </i>
                ))}
              </span>
            )}
          </div>
          {x.loop && (
            <p className={s.loop}>
              <svg viewBox="0 0 34 34">
                <path d="M27 5C33 17 26 29 14 28C5 27 3 17 8 11M3.5 15.5L8.4 10L13.6 14.4" />
              </svg>
              {x.loop}
            </p>
          )}
          <p className={s.note}>{x.note}</p>
        </div>
      ))}
    </div>
  );
}

function Counts({ p }: { p: Of<'counts'> }) {
  return (
    <div className={s.counts}>
      {p.items.map((x) => (
        <div key={x.name} data-mark={x.mark}>
          <Name>{x.name}</Name>
          <dl>
            {[
              { at: '전', ...x.before },
              { at: '후', ...x.after },
            ].map((v) => (
              <div key={v.at}>
                <dt>{v.at}</dt>
                <dd>
                  <Dots total={v.total} on={v.on} />
                  <strong>{v.label}</strong>
                </dd>
              </div>
            ))}
          </dl>
          <p className={s.note}>{x.note}</p>
        </div>
      ))}
    </div>
  );
}

function Drawing({ p }: { p: Exclude<Picture, { kind: 'screen' }> }) {
  switch (p.kind) {
    case 'papers':
      return <Papers p={p} />;
    case 'pile':
      return <Pile p={p} />;
    case 'split':
      return <Split p={p} />;
    case 'formats':
      return <Formats p={p} />;
    case 'steps':
      return <Steps p={p} />;
    case 'notices':
      return <Notices p={p} />;
    case 'counts':
      return <Counts p={p} />;
  }
}

/** paper 는 PDF 용. 앞쪽에 이미 실은 실제 화면과, 글에 숫자로 적힌 표본 나누기는 종이에서 덜어 냅니다. */
export default function TalkPictures({ pictures, paper }: { pictures: Picture[]; paper?: boolean }) {
  const shown = paper ? pictures.filter((p) => p.kind !== 'screen' && p.kind !== 'split') : pictures;
  if (shown.length === 0) return null;
  return (
    <div className={clsx(s.pictures, paper && s.paper)}>
      {shown.map((p) => (
        <figure key={p.title} data-kind={p.kind}>
          <p className={s.title}>
            {p.title}
            {p.example && <small>예시</small>}
          </p>
          {p.kind === 'screen' ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.src} alt={p.alt} {...photoSize(p.src)} loading="lazy" decoding="async" />
          ) : (
            <div role="img" aria-label={p.alt}>
              <Drawing p={p} />
            </div>
          )}
          {p.caption && <figcaption>{p.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}
