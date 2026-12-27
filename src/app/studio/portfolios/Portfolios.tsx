'use client';
/**
 * 회사별 포트폴리오 관리. content/applications 에 파일을 더하면 여기에도 저절로 나옵니다.
 * 제출 상태는 이 브라우저의 localStorage 에만 저장합니다(src/lib/applicationNotes.ts).
 */
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { listFolder, readFile, useOwner } from '@/app/maps/github';
import Choice from '@/app/studio/write/editor/Choice';
import CompanyLogo from '@/components/CompanyLogo';
import PencilUnderline from '@/components/PencilUnderline';
import SketchFrame from '@/components/sketch/SketchFrame';
import Thumbnail from '@/components/Thumbnail';
import { toast } from '@/components/Toast';
import { inOrder, isCommon, parseStates, readListed, stateCounts, stateOf, STATES, type Listed, type State, type States } from '@/lib/applicationNotes';
import { artFor } from '@/lib/art';
import { DOODLES } from '@/lib/doodles';
import { applicationPath } from '@/lib/pdf';
import s from './portfolios.module.css';

const FOLDER = 'content/applications';
const KEY = 'studio:portfolio-notes';

const stored = () => {
  try {
    return parseStates(localStorage.getItem(KEY));
  } catch {
    return {};
  }
};

export default function Portfolios() {
  const owner = useOwner();
  // 어느 회사에 지원했는지가 방문 통계의 화면 녹화에 남지 않게 ph-no-capture 로 가립니다.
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
  const [states, setStates] = useState<States>({});
  const [picked, setPicked] = useState<State>();
  const [error, setError] = useState('');

  const open = useCallback(async () => {
    setError('');
    try {
      const names = (await listFolder(FOLDER)).filter((n) => n.endsWith('.md') && !n.startsWith('_'));
      const files = await Promise.all(names.map(async (n) => readListed(n.slice(0, -3), (await readFile(`${FOLDER}/${n}`))?.text ?? '')));
      setStates(stored());
      setList(files);
    } catch (e) {
      setError(e instanceof Error ? e.message : '목록을 불러오지 못했어요.');
    }
  }, []);
  useEffect(() => void open(), [open]);

  const change = (id: string, state: State) => {
    // 다른 창에서 바꾼 상태를 덮어쓰지 않도록 저장된 것을 다시 읽어 이 회사만 바꿉니다.
    const next = { ...states, ...stored(), [id]: state };
    setStates(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      toast('이 브라우저에 저장하지 못했어요.', '사생활 보호 모드인지 확인해 주세요.');
    }
  };

  const counts = stateCounts(list ?? [], states);
  const shown = inOrder(list ?? [], states).filter((a) => !picked || (!isCommon(a) && stateOf(a, states) === picked));

  // 펼친 상태 목록을 닫으려고 카드를 눌렀을 때 그 카드의 포트폴리오가 함께 열리지 않게 합니다.
  const closing = useRef(false);
  const press = (e: PointerEvent<HTMLUListElement>) => {
    const open = e.currentTarget.querySelector('[aria-expanded="true"]');
    closing.current = !!open && !open.parentElement!.contains(e.target as Node);
  };
  const click = (e: MouseEvent) => {
    if (closing.current && e.detail > 0) {
      e.preventDefault();
      e.stopPropagation();
    }
    closing.current = false;
  };

  return (
    <>
      <header className={s.head}>
        <Link href="/projects/" className={s.back}>
          <span aria-hidden="true">←</span> <PencilUnderline seed="back-projects">프로젝트</PencilUnderline>
        </Link>
        <h1>회사별 포트폴리오</h1>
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
          <div className={s.filter} role="group" aria-label="제출 상태로 나눠 보기">
            <button type="button" aria-pressed={!picked} onClick={() => setPicked(undefined)}>
              {!picked && <SketchFrame seed="filter:all" radius={12} className={s.picked} />}
              전체 <span>{list.length}</span>
            </button>
            {counts.map((c) => (
              <button key={c.state} type="button" aria-pressed={picked === c.state} onClick={() => setPicked(c.state)}>
                {picked === c.state && <SketchFrame seed={`filter:${c.state}`} radius={12} className={s.picked} />}
                {c.state} <span>{c.count}</span>
              </button>
            ))}
          </div>
          {shown.length === 0 && <p className={s.quiet}>{picked} 상태인 회사가 없어요.</p>}
          <ul className={s.list} onPointerDownCapture={press} onClickCapture={click}>
            {shown.map((a) => (
              <Card key={a.id} app={a} state={stateOf(a, states)} onChange={(state) => change(a.id, state)} />
            ))}
          </ul>
          <p className={s.where}>제출 상태는 이 브라우저에만 저장돼요.</p>
        </>
      )}
    </>
  );
}

function Card({ app, state, onChange }: { app: Listed; state: State; onChange: (state: State) => void }) {
  const common = isCommon(app);
  const name = common ? '공통 포트폴리오' : (app.company ?? app.id);
  const field = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(false);
  // 카드가 화면 아래에 있으면 목록이 잘리지 않게 위로 펼칩니다.
  const place = () => {
    const box = field.current!.getBoundingClientRect();
    const need = field.current!.querySelector<HTMLElement>('[role="listbox"]')!.offsetHeight + 14;
    setUp(box.bottom + need > window.innerHeight && box.top > need);
  };
  const art = app.art && DOODLES[app.art.motif] ? artFor({ seed: `apply-${app.id}`, kind: 'project', ...app.art }) : undefined;
  const face = art ? (
    <span className={s.face}>
      <span className={`${s.mark} dance-on-hover`} aria-hidden="true">
        <Thumbnail art={art} bare shape="square" boil="hover" />
      </span>
      <span className={s.name}>{name}</span>
    </span>
  ) : (
    <CompanyLogo src={app.logo} name={name} />
  );
  return (
    <li className={s.card} data-portfolio={app.id} data-draft={app.draft || undefined}>
      <SketchFrame seed={`portfolio:${app.id}`} radius={18} fill className={s.frame} />
      {/* 링크의 ::after 가 카드 전체를 덮어, 상태를 고르는 칸 말고는 어디를 눌러도 포트폴리오가 열립니다. */}
      <h2>{app.draft ? face : <Link href={applicationPath(app.id)} className={s.open}>{face}</Link>}</h2>
      <p className={s.position}>{app.draft ? '아직 초안이라 열 수 있는 페이지가 없어요.' : common ? '회사를 정하지 않고 보여 줄 때 써요.' : app.position}</p>
      {!common && (
        <div ref={field} className={s.state} data-up={up || undefined} onPointerDownCapture={place} onKeyDownCapture={place}>
          <Choice size="md" label={`${name} 제출 상태`} value={state} options={STATES.map((x) => ({ value: x, label: x }))} onChange={onChange} />
        </div>
      )}
    </li>
  );
}
