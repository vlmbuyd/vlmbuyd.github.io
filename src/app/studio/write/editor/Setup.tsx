'use client';

/**
 * 처음 설정: 편집기에 필요한 열쇠 두 개를 순서대로 넣게 돕습니다.
 *
 * 1. GitHub 토큰 하나: 블로그 저장소에 글을 올리고(발행), 비공개 writing-skill 저장소에서 퇴고 지침을 읽습니다.
 *    작업실과 같은 자리(site-editor:github-token)에 두므로 작업실에서도 그대로 연결돼 있습니다.
 * 2. Anthropic API 키(선택): 있으면 퇴고와 그림을 버튼 하나로 합니다. 없으면 AI 작업대(요청문 복사, 답 붙여 넣기)로 합니다.
 *
 * 토큰과 키는 이 브라우저(localStorage)에만 두고 어디에도 올리지 않습니다.
 * 토큰 만들기 주소는 GitHub 공식 문서의 '주소로 토큰 칸 미리 채우기' 규칙을 따릅니다.
 */
import { useEffect, useRef, useState } from 'react';
import { desktop } from '@/lib/desktop';
import Anthropic from '@anthropic-ai/sdk';
import clsx from 'clsx';
import { connect, disconnect, useOwner } from '@/app/maps/github';
import { API_KEY, readSetting } from '../lib/revise';
import { cachedSkill, loadSkillFromGitHub, type Skill } from '../lib/skill';
import s from '../write.module.css';

const TOKEN_URL =
  'https://github.com/settings/personal-access-tokens/new?' +
  new URLSearchParams({
    name: 'blog-writer',
    description: '블로그 글쓰기 편집기: vlmbuyd.github.io 발행, writing-skill 읽기',
    target_name: 'vlmbuyd',
    expires_in: '366',
    contents: 'write',
  }).toString();
const KEY_URL = 'https://platform.claude.com/keys/api-keys';
/** 블로그 편집 토큰 자리 (src/app/maps/github.ts 와 같은 이름) */
const TOKEN_KEY = 'site-editor:github-token';
const NOTICE_KEY = 'blog-writer:skill-notice-hidden';

type Check = { kind: 'idle' } | { kind: 'busy' } | { kind: 'ok'; text: string } | { kind: 'bad'; text: string };

function Status({ c }: { c: Check }) {
  if (c.kind === 'idle') return null;
  if (c.kind === 'busy') return <p className={s.hint}>확인하는 중</p>;
  return <p className={clsx(s.hint, c.kind === 'ok' ? s.goodText : s.badText)}>{c.text}</p>;
}

function Paste({ id, label, placeholder, onSubmit, busy }: { id: string; label: string; placeholder: string; onSubmit: (v: string) => void; busy: boolean }) {
  const [value, setValue] = useState('');
  return (
    <form
      className={s.row}
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onSubmit(value.trim());
        setValue('');
      }}
    >
      <input id={id} aria-label={label} type="password" autoComplete="off" spellCheck={false} value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} />
      <button type="submit" disabled={busy || !value.trim()}>
        연결
      </button>
    </form>
  );
}

export default function Setup({
  always = false,
  keyOnly = false,
  onSkill,
  onKey,
}: {
  always?: boolean;
  /** 그림 창처럼 API 키만 필요한 곳에서 2단계만 보여 줘요. */
  keyOnly?: boolean;
  onSkill?: (s: Skill) => void;
  onKey?: () => void;
}) {
  const owner = useOwner();
  const [skill, setSkill] = useState<Skill | null | undefined>(undefined);
  const [hasKey, setHasKey] = useState<boolean | undefined>(undefined);
  const [gh, setGh] = useState<Check>({ kind: 'idle' });
  const [key, setKey] = useState<Check>({ kind: 'idle' });
  const [closed, setClosed] = useState(false);
  const [hasToken, setHasToken] = useState<boolean | undefined>(undefined);
  const [full, setFull] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    cachedSkill().then((x) => setSkill(x ?? null));
    setHasKey(!!readSetting(API_KEY));
    if (desktop) window.studio.token().then(setHasToken, () => setHasToken(true));
    else setHasToken(!!readSetting(TOKEN_KEY));
    try {
      setClosed(localStorage.getItem(NOTICE_KEY) === '1');
    } catch {}
  }, []);

  // 토큰은 있는데 라이팅 스킬을 이 기기에 아직 못 읽어 뒀으면, 조용히 한 번 읽어 봅니다.
  const tried = useRef(false);
  useEffect(() => {
    if (always || tried.current || owner.status !== 'owner' || skill !== null) return;
    tried.current = true;
    loadSkillFromGitHub().then((r) => {
      if (typeof r !== 'string') {
        setSkill(r);
        onSkill?.(r);
      }
    });
  }, [always, owner.status, skill, onSkill]);

  const readSkill = async () => {
    if (desktop && skill) {
      setGh({ kind: 'ok', text: 'GitHub에 연결했어요.' });
      return;
    }
    const r = await loadSkillFromGitHub();
    if (typeof r === 'string') {
      setGh({ kind: 'bad', text: `발행은 돼요. 다만 ${r} 토큰을 만들 때 writing-skill 저장소도 골랐는지 확인해 주세요.` });
      return;
    }
    setSkill(r);
    onSkill?.(r);
    setGh({ kind: 'ok', text: `연결됐어요. 발행과 라이팅 스킬 읽기(${r.version}) 모두 돼요.` });
  };

  const ghDone = owner.status === 'owner';
  const skillDone = !!skill;
  const keyDone = !!hasKey;
  const loading = skill === undefined || hasKey === undefined || owner.status === 'unknown' || owner.status === 'checking';
  // 키는 선택이라 GitHub 토큰과 라이팅 스킬만 되면 끝난 것으로 봅니다.
  const allDone = ghDone && skillDone;
  // 처음부터 다 돼 있으면 보이지 않고, 이번에 막 끝냈으면 '끝났어요' 를 보여 준 뒤 닫을 수 있게 합니다.
  const freshlyDone = gh.kind !== 'idle' || key.kind !== 'idle';
  // 블로그 첫 화면에서는 GitHub 토큰이 없을 때만 처음 설정을 펼칩니다. 토큰이 이미 있으면 새로 고쳐도 다시 뜨지 않고,
  // 문제가 있을 때만 한 줄 안내를 보여 줍니다. Claude 키는 선택이라 없어도 아무것도 띄우지 않습니다.
  if (!always && !full && !freshlyDone) {
    if (hasToken === undefined || (hasToken && loading)) return null;
    if (hasToken && !ghDone) {
      return (
        <p className={clsx(s.callout, s.bad)} role="status">
          {owner.status === 'error' ? owner.message : '이 브라우저의 GitHub 토큰으로 주인 확인이 되지 않았어요. 기간이 끝났거나 다른 계정의 토큰일 수 있어요.'}{' '}
          <button type="button" onClick={() => setFull(true)}>
            토큰 다시 연결
          </button>
        </p>
      );
    }
    if (ghDone && !skillDone) {
      if (closed) return null;
      return (
        <p className={clsx(s.hint, s.setupNotice)} role="status">
          라이팅 스킬을 아직 못 읽었어요. 퇴고할 때 지침으로 써요.{' '}
          <button type="button" onClick={() => (setGh({ kind: 'busy' }), readSkill())}>
            다시 읽기
          </button>{' '}
          <button
            type="button"
            onClick={() => {
              setClosed(true);
              try {
                localStorage.setItem(NOTICE_KEY, '1');
              } catch {}
            }}
          >
            닫기
          </button>
        </p>
      );
    }
    if (ghDone) return null;
  }
  if (!always && dismissed) return null;

  const linkGitHub = async (v: string) => {
    setGh({ kind: 'busy' });
    if (!(await connect(v))) {
      // 까닭은 주인 확인 상태(owner.message)로 보여 줍니다.
      setGh({ kind: 'idle' });
      return;
    }
    await readSkill();
  };

  const linkKey = async (v: string) => {
    setKey({ kind: 'busy' });
    try {
      // 모델 목록 읽기는 토큰을 쓰지 않아 요금이 나가지 않습니다.
      await new Anthropic({ apiKey: v, dangerouslyAllowBrowser: true, maxRetries: 1 }).models.list({ limit: 1 });
    } catch (e) {
      const auth = e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError;
      setKey({ kind: 'bad', text: auth ? '키가 맞지 않아요. 복사가 잘렸는지 확인해 주세요.' : 'Anthropic 에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.' });
      return;
    }
    try {
      localStorage.setItem(API_KEY, v);
    } catch {
      setKey({ kind: 'bad', text: '브라우저가 저장을 막고 있어요. 사생활 보호 모드인지 확인해 주세요.' });
      return;
    }
    setHasKey(true);
    setKey({ kind: 'ok', text: '키가 맞아요. 퇴고와 그림 그리기를 쓸 수 있어요.' });
    onKey?.();
  };

  const keyForm = (
    <>
              <a className={s.primary} href={KEY_URL} target="_blank" rel="noopener noreferrer">
                Claude 콘솔에서 키 만들기
              </a>
              <p className={s.hint}>
                <b>Create key</b> 를 누르고 이름을 blog-writer 로 적어 만든 뒤, 한 번만 보이는 키를 복사해 아래에 붙여 넣어 주세요. 요금은 이 키의 API 계정으로 나가요.
              </p>
              <Paste id="setup-anthropic" label="Anthropic API 키" placeholder="sk-ant- 로 시작하는 키" onSubmit={linkKey} busy={key.kind === 'busy'} />
    </>
  );

  return (
    <section className={clsx(s.setup, always && s.setupFlat)} aria-label="처음 설정">
      {!always && (
        <header>
          <h2>처음 설정</h2>
          <p className="muted">{desktop ? '글을 발행하려면 GitHub 토큰을 연결해 주세요. 이 Mac에 암호화해서 저장해요.' : 'GitHub 토큰 하나면 돼요. Claude 키는 선택이에요. 넣은 것은 이 브라우저에만 저장되고 어디에도 올라가지 않아요.'}</p>
        </header>
      )}

      <ol className={s.steps}>
        {!keyOnly && (
        <li className={clsx(ghDone && skillDone && s.stepDone)}>
          <h3>
            <span className={s.stepNo}>{ghDone && skillDone ? '✓' : '1'}</span> GitHub 토큰 <small className="faint">발행과 라이팅 스킬 읽기</small>
          </h3>
          {ghDone ? (
            <>
              <p className={s.hint}>
                {owner.status === 'owner' && owner.login} 계정으로 연결돼 있어요. {skillDone ? `라이팅 스킬(${skill!.version})도 읽어 뒀어요.` : '라이팅 스킬은 아직 못 읽었어요.'}
              </p>
              <div className={s.row}>
                {!skillDone && (
                  <button type="button" onClick={() => (setGh({ kind: 'busy' }), readSkill())}>
                    라이팅 스킬 다시 읽기
                  </button>
                )}
                <button type="button" onClick={async () => { await disconnect(); setHasToken(false); setGh({ kind: 'idle' }); }}>
                  토큰 바꾸기
                </button>
                {!desktop && <button type="button" onClick={() => void navigator.clipboard.writeText(readSetting(TOKEN_KEY)).then(() => setGh({ kind: 'ok', text: '복사했어요. 6log 앱의 설정에 붙여 넣고 연결을 누르세요. 비밀번호와 같으니 다른 곳에는 붙여 넣지 마세요.' }), () => setGh({ kind: 'bad', text: '브라우저가 복사를 막았어요.' }))}>
                  앱에 붙여 넣을 토큰 복사
                </button>}
              </div>
            </>
          ) : (
            <>
              <a className={s.primary} href={TOKEN_URL} target="_blank" rel="noopener noreferrer">
                GitHub 에서 토큰 만들기
              </a>
              <p className={s.hint}>
                이름, 기간, 권한은 채워져 있어요. <b>Repository access</b> 에서 <b>Only select repositories</b> 를 누르고 <b>vlmbuyd.github.io</b> {desktop ? '만 선택해도 돼요. GitHub에서 스킬도 읽으려면 writing-skill을 함께 선택해 주세요.' : '와 writing-skill을 골라 주세요.'} 그런 다음 맨 아래 <b>Generate token</b> 을 누르고, 나온 토큰을 복사해 아래에 붙여 넣어 주세요.
              </p>
              {desktop && <p className={s.hint}>브라우저에서 쓰는 토큰을 그대로 쓰려면, 그 브라우저로 블로그의 글쓰기 설정을 열고 <b>앱에 붙여 넣을 토큰 복사</b>를 눌러 주세요. GitHub는 만든 토큰을 다시 보여 주지 않고, 다시 만들면 브라우저에 넣어 둔 토큰이 멈춰요.</p>}
              <Paste id="setup-github" label="GitHub 토큰" placeholder="github_pat_ 로 시작하는 토큰" onSubmit={linkGitHub} busy={gh.kind === 'busy'} />
              {owner.status === 'error' && gh.kind !== 'busy' && <p className={clsx(s.hint, s.badText)}>{owner.message}</p>}
            </>
          )}
          <Status c={gh} />
        </li>
        )}

        {!desktop && <li className={clsx(keyDone && s.stepDone)}>
          <h3>
            <span className={s.stepNo}>{keyDone ? '✓' : keyOnly ? '1' : '2'}</span> Anthropic API 키 <small className="faint">{keyOnly ? '퇴고와 그림 그리기' : '선택'}</small>
          </h3>
          {keyDone ? (
            <div className={s.row}>
              <span className={s.saved}>이 브라우저에 넣어 뒀어요</span>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem(API_KEY);
                  } catch {}
                  setHasKey(false);
                  setKey({ kind: 'idle' });
                }}
              >
                키 바꾸기
              </button>
            </div>
          ) : keyOnly ? (
            <>
              {keyForm}
            </>
          ) : (
            <>
              <p className={s.hint}>없어도 돼요. 키가 없으면 퇴고와 그림은 AI 작업대에서 요청문을 복사해 Claude 앱이나 크롬의 Claude 확장으로 해요.</p>
              <details className={s.keyMore}>
                <summary>API 크레딧이 있으면 키 넣기</summary>
              {keyForm}
              </details>
            </>
          )}
          <Status c={key} />
        </li>}
      </ol>

      {!always && allDone && (
        <div className={s.row}>
          <span className={s.saved}>설정이 끝났어요</span>
          <button type="button" onClick={() => setDismissed(true)}>
            닫기
          </button>
        </div>
      )}
    </section>
  );
}

