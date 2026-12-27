'use client';
/**
 * 회사별 포트폴리오 관리. content/applications 에 파일을 더하면 여기에도 저절로 나옵니다.
 * 상태, 낸 날, 메모는 이 브라우저의 localStorage 에만 저장합니다(src/lib/applicationNotes.ts).
 */
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { listFolder, OWNER, readFile, REPO, useOwner } from '@/app/maps/github';
import LinkIcon from '@/components/LinkIcon';
import PencilUnderline from '@/components/PencilUnderline';
import SketchFrame from '@/components/sketch/SketchFrame';
import { toast } from '@/components/Toast';
import { SITE } from '@/data/site';
import { BLANK, changeNote, inOrder, parseNotes, readListed, STATES, type Listed, type Note, type Notes } from '@/lib/applicationNotes';
import { applicationPath, applicationPdf } from '@/lib/pdf';
import s from './portfolios.module.css';

const FOLDER = 'content/applications';
const KEY = 'studio:portfolio-notes';

const stored = () => {
  try {
    return parseNotes(localStorage.getItem(KEY));
  } catch {
    return {};
  }
};
const today = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};

export default function Portfolios() {
  const owner = useOwner();
  // 회사 이름과 메모가 방문 통계의 화면 녹화에 남지 않게 ph-no-capture 로 가립니다.
  return (
    <div className={`wrap ph-no-capture ${s.page}`}>
      {owner.status === 'owner' ? <Shelf /> : owner.status === 'visitor' || owner.status === 'error' ? <Closed message={owner.status === 'error' ? owner.message : ''} /> : <p className={s.quiet} role="status">잠시만 기다려 주세요.</p>}
    </div>
  );
}

function Closed({ message }: { message: string }) {
  return (
    <section className={s.closed}>
      <h1>블로그 주인만 볼 수 있는 페이지예요</h1>
      <p className={s.quiet} role={message ? 'alert' : undefined}>
        {message || '주인이라면 작업실에서 GitHub 토큰을 연결한 뒤 다시 열어 주세요.'}
      </p>
      <p className={s.ways}>
        <Link href="/projects/">
          <PencilUnderline seed="closed-projects">프로젝트 보러 가기</PencilUnderline>
        </Link>
        <Link href="/studio/">
          <PencilUnderline seed="closed-studio">작업실에서 토큰 연결하기</PencilUnderline>
        </Link>
      </p>
    </section>
  );
}

function Shelf() {
  const [list, setList] = useState<Listed[]>();
  const [notes, setNotes] = useState<Notes>({});
  const [error, setError] = useState('');

  const open = useCallback(async () => {
    setError('');
    try {
      const names = (await listFolder(FOLDER)).filter((n) => n.endsWith('.md') && !n.startsWith('_'));
      const files = await Promise.all(names.map(async (n) => readListed(n.slice(0, -3), (await readFile(`${FOLDER}/${n}`))?.text ?? '')));
      const kept = stored();
      setNotes(kept);
      setList(inOrder(files, kept));
    } catch (e) {
      setError(e instanceof Error ? e.message : '목록을 불러오지 못했어요.');
    }
  }, []);
  useEffect(() => void open(), [open]);

  const change = (id: string, part: Partial<Note>) => {
    // 다른 창에서 적은 기록을 덮어쓰지 않도록 저장된 것을 다시 읽어 이 회사만 바꿉니다.
    const all = { ...notes, ...stored() };
    const next = { ...all, [id]: changeNote(notes[id] ?? BLANK, part, today()) };
    setNotes(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      toast('이 브라우저에 저장하지 못했어요.', '사생활 보호 모드인지 확인해 주세요.');
    }
  };

  return (
    <>
      <header className={s.head}>
        <Link href="/projects/" className={s.back}>
          <span aria-hidden="true">←</span> <PencilUnderline seed="back-projects">프로젝트</PencilUnderline>
        </Link>
        <h1>회사별 포트폴리오</h1>
        <p>
          지원할 때 낸 포트폴리오를 회사마다 모아 두었어요. 이 화면은 나에게만 보이지만, 포트폴리오 페이지는 주소를 아는 사람이면 누구나 열 수 있어요.
        </p>
      </header>
      {error ? (
        <p className={s.quiet} role="alert">
          {error}{' '}
          <button type="button" className={s.again} onClick={open}>
            다시 불러오기
          </button>
        </p>
      ) : !list ? (
        <p className={s.quiet} role="status">포트폴리오를 불러오는 중이에요.</p>
      ) : list.length === 0 ? (
        <p className={s.quiet}>아직 만든 포트폴리오가 없어요.</p>
      ) : (
        <>
          <ul className={s.list}>
            {list.map((a) => (
              <Card key={a.id} app={a} note={notes[a.id] ?? BLANK} onChange={(part) => change(a.id, part)} />
            ))}
          </ul>
          <p className={s.where}>상태, 낸 날, 메모는 이 브라우저에만 저장돼요. 다른 기기에서는 보이지 않고, 브라우저 기록을 지우면 함께 사라져요.</p>
        </>
      )}
    </>
  );
}

function Card({ app, note, onChange }: { app: Listed; note: Note; onChange: (part: Partial<Note>) => void }) {
  const common = app.id === 'base';
  const name = common ? '공통 포트폴리오' : (app.company ?? app.id);
  const path = applicationPath(app.id);
  const url = SITE.url + path;
  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => toast('포트폴리오 주소를 복사했어요.', url),
      () => toast('복사하지 못했어요. 아래 주소를 직접 복사해 주세요.', url),
    );
  return (
    <li className={s.card} data-portfolio={app.id}>
      <SketchFrame seed={`portfolio:${app.id}`} radius={18} fill className={s.frame} />
      <div className={s.top}>
        <div>
          <h2>{name}</h2>
          <p className={s.position}>{common ? '회사를 정하지 않고 보여 줄 때 써요.' : app.position}</p>
        </div>
        {!common && (
          <select className={s.state} aria-label={`${name} 지원 상태`} value={note.state} onChange={(e) => onChange({ state: e.target.value as Note['state'] })}>
            {STATES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        )}
      </div>
      {app.headline && <p className={s.headline}>{app.headline}</p>}
      {app.draft && <p className={s.quiet}>아직 초안이라 페이지와 PDF가 없어요.</p>}
      <div className={s.actions}>
        {!app.draft && (
          <>
            <Link href={path}>
              <LinkIcon kind="site" size={19} />
              <PencilUnderline seed={`${app.id}-open`}>페이지 보기</PencilUnderline>
            </Link>
            <button type="button" onClick={copy}>
              <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" filter="url(#pencil)">
                <path d="M8.6 8.4C8.7 7.6 9.1 7.2 9.9 7.1L18.6 7.2C19.5 7.3 19.9 7.7 19.9 8.6L19.8 18.9C19.7 19.8 19.3 20.2 18.4 20.2L10 20.1C9.1 20 8.7 19.6 8.7 18.7Z" />
                <path d="M15.4 4.2L5.6 4C4.7 4.1 4.2 4.6 4.2 5.5L4.3 15.8" stroke="var(--accent)" />
              </svg>
              <PencilUnderline seed={`${app.id}-copy`}>주소 복사</PencilUnderline>
            </button>
            <a href={applicationPdf(app.id)} download={`김예안_${app.company ?? '공통'}_포트폴리오.pdf`}>
              <LinkIcon kind="pdf" size={19} />
              <PencilUnderline seed={`${app.id}-pdf`}>PDF 받기</PencilUnderline>
            </a>
          </>
        )}
        {app.jd && (
          <a href={app.jd} target="_blank" rel="noopener noreferrer">
            <LinkIcon kind="post" size={19} />
            <PencilUnderline seed={`${app.id}-jd`}>채용 공고 보기</PencilUnderline>
          </a>
        )}
        <a href={`https://github.com/${OWNER}/${REPO}/edit/main/${FOLDER}/${encodeURIComponent(app.id)}.md`} target="_blank" rel="noopener noreferrer">
          <LinkIcon kind="github" size={19} />
          <PencilUnderline seed={`${app.id}-edit`}>GitHub에서 고치기</PencilUnderline>
        </a>
      </div>
      {!common && (
        <div className={s.notes}>
          <label>
            낸 날
            <input type="date" value={note.date} onChange={(e) => onChange({ date: e.target.value })} />
          </label>
          <label>
            메모
            <textarea rows={1} value={note.memo} placeholder="면접 날짜나 다음에 할 일을 적어 두세요" onChange={(e) => onChange({ memo: e.target.value })} />
          </label>
        </div>
      )}
    </li>
  );
}
