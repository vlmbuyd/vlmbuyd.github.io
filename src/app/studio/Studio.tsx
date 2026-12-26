'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import ConceptCanvas from '../maps/ConceptCanvas';
import { fromFile } from '../maps/canvas';
import type { Canvas } from '../maps/model';
import { connect, copyToken, disconnect, readFile, useOwner, writeFile, OWNER } from '../maps/github';
import s from './studio.module.css';

type Series = { id: string; title: string; maps: { id: string; title: string; note?: string }[] };

const starter = (title: string) =>
  JSON.stringify(
    {
      nodes: [{ id: crypto.randomUUID().replaceAll('-', '').slice(0, 16), type: 'text', text: `# ${title}`, x: 0, y: 0, width: 360, height: 120 }],
      edges: [],
    },
    null,
    2,
  ) + '\n';

/** 시리즈 앞부분의 maps 목록에 새 지도를 한 줄 더합니다. 다른 줄은 그대로 둡니다. */
function addMap(md: string, entry: { id: string; title: string; note?: string }) {
  const end = md.indexOf('\n---', 3);
  if (!md.startsWith('---') || end < 0) throw Error('시리즈 파일의 앞부분을 읽지 못했어요.');
  const lines = md.slice(0, end).split('\n');
  const line = `  - { title: ${JSON.stringify(entry.title)}${entry.note ? `, note: ${JSON.stringify(entry.note)}` : ''}, id: ${entry.id} }`;
  const at = lines.findIndex((l) => /^maps:\s*(\[\s*\])?\s*$/.test(l));
  if (at < 0) lines.push('maps:', line);
  else {
    lines[at] = 'maps:';
    let i = at + 1;
    while (i < lines.length && /^\s+\S/.test(lines[i])) i++;
    lines.splice(i, 0, line);
  }
  return lines.join('\n') + md.slice(end);
}

export default function Studio({ series }: { series: Series[] }) {
  const params = useSearchParams();
  const open = params.get('map');
  const owner = useOwner();
  if (open && /^[a-z0-9-]+$/.test(open) && owner.status === 'owner') {
    const known = series.flatMap((v) => v.maps.map((m) => ({ ...m, series: v.id, book: v.title }))).find((m) => m.id === open);
    const fallback = series.find((v) => v.id === params.get('series'));
    return (
      <RemoteMap
        id={open}
        title={known?.title ?? params.get('title') ?? open}
        series={known?.series ?? fallback?.id ?? series[0].id}
        book={known?.book ?? fallback?.title ?? series[0].title}
      />
    );
  }
  return <Desk series={series} pending={open ?? undefined} />;
}

function RemoteMap({ id, title, series, book }: { id: string; title: string; series: string; book: string }) {
  const [file, setFile] = useState<{ canvas: Canvas; sha: string }>();
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    readFile(`content/maps/${id}.canvas`)
      .then((found) => {
        if (!live) return;
        if (!found) return setError('저장소에서 이 지도를 찾지 못했어요.');
        setFile({ canvas: fromFile(found.text), sha: found.sha });
      })
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [id]);
  if (file) return <ConceptCanvas key={id} canvas={file.canvas} sha={file.sha} id={id} title={title} series={series} book={book} />;
  return (
    <div className={`wrap ${s.desk}`}>
      <p className={error ? s.error : s.muted} role={error ? 'alert' : 'status'}>
        {error || '저장소에서 지도를 불러오는 중이에요.'}
      </p>
      <Link href="/studio/" className="arrow-link">
        작업실로 <span className="arrow">→</span>
      </Link>
    </div>
  );
}

function Desk({ series, pending }: { series: Series[]; pending?: string }) {
  const owner = useOwner();
  const router = useRouter();
  const [secret, setSecret] = useState('');
  const [copied, setCopied] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [made, setMade] = useState<{ id: string; title: string; series: string }>();
  const ids = new Set(series.flatMap((v) => v.maps.map((m) => m.id)));

  async function link(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (await connect(secret)) setSecret('');
    setBusy(false);
  }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const title = String(form.get('title')).trim();
    const id = String(form.get('id')).trim();
    const note = String(form.get('note') ?? '').trim() || undefined;
    const book = series.find((v) => v.id === form.get('series'))!;
    if (ids.has(id)) return setStatus('같은 주소의 지도가 이미 있어요. 다른 주소를 골라 주세요.');
    setBusy(true);
    try {
      setStatus('지도 파일을 만드는 중이에요.');
      await writeFile(`content/maps/${id}.canvas`, starter(title), `Create concept map ${id}`);
      setStatus('시리즈에 지도를 넣는 중이에요.');
      const path = `content/series/${book.id}.md`;
      const md = await readFile(path);
      if (!md) throw Error('시리즈 파일을 찾지 못했어요.');
      await writeFile(path, addMap(md.text, { id, title, note }), `Link concept map ${id}`, md.sha);
      setStatus('');
      setMade({ id, title, series: book.id });
      router.push(`/studio/?map=${id}&title=${encodeURIComponent(title)}&series=${book.id}`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : '지도를 만들지 못했어요.');
    }
    setBusy(false);
  }

  return (
    <div className={`wrap ${s.desk}`}>
      <header className={s.head}>
        <span className="eyebrow">Studio</span>
        <h1>작업실</h1>
        <p>컨셉맵을 새로 만들고 고치는 곳입니다. GitHub 토큰으로 사이트 주인인지 확인한 뒤에만 저장할 수 있어요.</p>
        <Link href="/studio/write/" className="arrow-link">글쓰기 편집기 열기</Link>
      </header>

      <section className={s.card} aria-labelledby="studio-token">
        <h2 id="studio-token">GitHub 연결</h2>
        {owner.status === 'owner' ? (
          <div className={s.row}>
            <p>
              <strong>{owner.login}</strong> 계정으로 연결했어요. 토큰은 이 브라우저에만 저장되어 있습니다.
            </p>
            <button type="button" className={s.ghost} onClick={() => void copyToken().then(setCopied)}>
              앱에 붙여 넣을 토큰 복사
            </button>
            <button type="button" className={s.ghost} onClick={disconnect}>
              연결 끊기
            </button>
            {copied && <p className={s.muted} role="status">{copied}</p>}
          </div>
        ) : owner.status === 'checking' || owner.status === 'unknown' ? (
          <p className={s.muted}>토큰을 확인하는 중이에요.</p>
        ) : (
          <form className={s.token} onSubmit={link}>
            <label htmlFor="studio-secret">Fine-grained 토큰</label>
            <div className={s.row}>
              <input
                id="studio-secret"
                type="password"
                autoComplete="off"
                spellCheck="false"
                placeholder="github_pat_로 시작하는 토큰"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                required
              />
              <button type="submit" className={s.primary} disabled={busy || !secret.trim()}>
                {busy ? '확인 중' : '연결'}
              </button>
            </div>
            {owner.status === 'error' && (
              <p className={s.error} role="alert">
                {owner.message}
              </p>
            )}
            <p className={s.muted}>
              {OWNER} 계정의 토큰만 받습니다. vlmbuyd.github.io 저장소 하나에 Contents 읽기와 쓰기 권한을 준 토큰이면 됩니다.
            </p>
          </form>
        )}
      </section>

      {owner.status === 'owner' && (
        <>
          <section className={s.card} aria-labelledby="studio-new">
            <h2 id="studio-new">새 지도 만들기</h2>
            <form className={s.grid} onSubmit={create}>
              <label>
                제목
                <input name="title" required maxLength={60} placeholder="예: 이벤트 루프 컨셉맵" autoComplete="off" />
              </label>
              <label>
                주소
                <input
                  name="id"
                  required
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  maxLength={48}
                  placeholder="event-loop"
                  autoComplete="off"
                  spellCheck="false"
                  title="영문 소문자, 숫자, 하이픈(-)으로 적어 주세요."
                />
                <small>/maps/ 뒤에 붙는 주소예요. 영문 소문자, 숫자, 하이픈으로 적어 주세요.</small>
              </label>
              <label>
                시리즈
                <select name="series" required defaultValue={series[0]?.id}>
                  {series.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                한 줄 설명 <span className={s.optional}>선택</span>
                <input name="note" maxLength={120} placeholder="시리즈 페이지에서 지도 아래에 보이는 문장" autoComplete="off" />
              </label>
              <div className={s.actions}>
                <button type="submit" className={s.primary} disabled={busy}>
                  {busy ? '만드는 중' : '만들고 편집하기'}
                </button>
                <span role="status" className={status && !busy ? s.error : s.muted}>
                  {status}
                </span>
              </div>
            </form>
            {made && (
              <p className={s.muted}>
                {made.title}을 만들었어요. 편집 화면이 열리지 않으면{' '}
                <Link href={`/studio/?map=${made.id}&title=${encodeURIComponent(made.title)}&series=${made.series}`}>여기를 눌러 주세요</Link>.
              </p>
            )}
          </section>

          <section className={s.card} aria-labelledby="studio-maps">
            <h2 id="studio-maps">지금 있는 지도</h2>
            <p className={s.muted}>지도를 열고 위쪽의 편집을 누르면 바로 고칠 수 있어요. 방금 만든 지도는 배포가 끝나기 전까지 여기서 여세요.</p>
            <ul className={s.maps}>
              {series
                .filter((v) => v.maps.length)
                .flatMap((v) =>
                  v.maps.map((m) => (
                    <li key={m.id}>
                      <Link href={`/maps/${m.id}/`}>
                        <strong>{m.title}</strong>
                        <span>{v.title}</span>
                      </Link>
                      <Link className={s.ghost} href={`/studio/?map=${m.id}`}>
                        최신본 열기
                      </Link>
                    </li>
                  )),
                )}
            </ul>
          </section>
        </>
      )}
      {pending && owner.status !== 'owner' && <p className={s.muted}>지도를 열려면 먼저 GitHub를 연결해 주세요.</p>}
    </div>
  );
}
