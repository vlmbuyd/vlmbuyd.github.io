'use client';

/**
 * 첫 화면의 '공부 대화로 노트 만들기'.
 * AI 사이드패널에서 받은 노트(또는 대화 전체)를 붙여 넣으면 이 기기에 새 초안을 만들어 엽니다.
 *
 * 공부 짝 지침과 책 본문은 http-study 저장소가 내놓습니다(https://vlmbuyd.github.io/http-study/study/).
 * 블로그는 그 지침을 그때그때 읽어 오기만 하고 따로 두지 않습니다.
 */
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { extractNote, noteFromConversation } from '../lib/importNote';
import { API_KEY, readSetting } from '../lib/revise';
import s from '../write.module.css';
import n from './import.module.css';

const STUDY = 'https://vlmbuyd.github.io/http-study/study/';
const GUIDE_URL = `${STUDY}guide.md`;
const BOOK_URL = `${STUDY}http-book.md`;
const SHORTCUT = `${STUDY} 읽고 2주차 공부할 거야`;

type Phase = { kind: 'idle' } | { kind: 'raw' } | { kind: 'busy' } | { kind: 'error'; message: string };

export default function ImportNote({ onNote }: { onNote: (note: { frontMatter: string; body: string }) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const [copied, setCopied] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const promptBox = useRef<HTMLTextAreaElement>(null);
  const [hasKey, setHasKey] = useState(false);
  useEffect(() => setHasKey(!!readSetting(API_KEY)), [phase.kind]);
  const [prompt, setPrompt] = useState('');
  useEffect(() => {
    const ctl = new AbortController();
    fetch(GUIDE_URL, { signal: ctl.signal })
      .then((r) => (r.ok ? r.text() : ''))
      .then(setPrompt)
      .catch(() => {});
    return () => ctl.abort();
  }, []);

  const copyText = (t: string) => navigator.clipboard.writeText(t).catch(() => {});

  const copyPrompt = async () => {
    if (!prompt) return copyText(SHORTCUT);
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      // 클립보드를 못 쓰는 브라우저에서는 지침을 펼쳐 직접 복사하게 합니다.
      promptBox.current?.select();
      document.execCommand?.('copy');
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  const make = async () => {
    const note = extractNote(text);
    if (note) return onNote(note);
    setPhase({ kind: 'raw' });
  };

  const viaClaude = async () => {
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setPhase({ kind: 'busy' });
    try {
      await onNote(await noteFromConversation(text, prompt, ctl.signal));
    } catch (e) {
      setPhase({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  };


  return (
    <section className={clsx(s.homeSection, n.card)} aria-labelledby="import-note-title">
      <div className={n.head}>
        <h2 id="import-note-title">공부 대화로 노트 만들기</h2>
        {!open && (
          <button type="button" onClick={() => setOpen(true)}>
            열기
          </button>
        )}
      </div>
      <ol className={n.steps}>
        <li>
          책을 읽기 전에 <a href="https://vlmbuyd.github.io/http-study/" target="_blank" rel="noopener">스터디판</a>의 절 위 <b>AI에게 공부 시작 문장 복사</b> 단추로 문장을 복사해 AI 대화창에 붙여 넣어요. 주소만 주려면 <b>{STUDY} 읽고 2주차 공부할 거야</b> 처럼 보내요. AI는 범위를 다 읽고 질문을 기다려요. 그다음 편하게 묻고, 끝나면 <b>블로그 노트로 정리</b> 라고 보내요.
          <div className={s.row}>
            <button type="button" onClick={copyPrompt}>
              {copied ? '복사했어요' : 'AI에게 줄 지침 복사'}
            </button>
          </div>
        </li>
        <li>
          매번 주소를 붙이기 귀찮으면 한 번만 설정해 두세요. 그다음부터는 <b>2장 공부할 거야</b> 만 말하면 돼요.
          <ul className={n.setup}>
            <li>
              <b>ChatGPT</b>: 프로젝트(또는 내 GPT)를 하나 만들고, 지침 칸에 위 지침을 붙여 넣고, 파일에 <a href={BOOK_URL} target="_blank" rel="noopener">책 파일(http-book.md)</a> 을 올려요.
            </li>
            <li>
              <b>Claude 앱</b>: 프로젝트를 만들고 프로젝트 지침에 위 지침을, 프로젝트 지식에 같은 책 파일을 올려요.
            </li>
            <li>
              <b>브라우저 확장</b>: 스터디판 단추가 가장 확실해요. 단축 명령에 넣어 두려면 이 문장을 쓰고 주차만 바꿔요.{' '}
              <button type="button" onClick={() => copyText(SHORTCUT)}>
                단축 문장 복사
              </button>
            </li>
            <li>
              <b>Claude Code, Codex</b>: http-study 저장소를 열고 <b>2장 공부할 거야</b> 라고 말하면 돼요. 정리한 노트는 옆 폴더의 블로그 저장소 초안으로 넘어와요.
            </li>
          </ul>
        </li>
        <li>AI가 준 코드 블록을 복사해 여기에 붙여 넣으면 study 초안이 만들어져요. 대화를 통째로 붙여 넣어도 돼요.</li>
      </ol>

      {open && (
        <>
          <textarea
            className={clsx(n.paste, s.code)}
            value={text}
            onChange={(e) => (setText(e.target.value), phase.kind !== 'busy' && setPhase({ kind: 'idle' }))}
            placeholder={'---\ntitle: "..."\ncategory: study\n---\n## 책 내용 정리\n...'}
            aria-label="AI가 정리한 노트나 대화"
            spellCheck={false}
          />
          {phase.kind === 'raw' && (
            <div className={s.callout}>
              <p>노트 형식이 아니라 대화로 보여요. {hasKey ? 'Claude 에게 지침대로 정리해 달라고 할까요? 요금은 처음 설정에 넣은 API 키로 나가요.' : '대화하던 AI에게 지침을 붙여 넣어 정리를 받거나, 처음 설정에서 Anthropic API 키를 넣으면 여기서 바로 정리할 수 있어요.'}</p>
              {hasKey && prompt && (
                <button type="button" onClick={viaClaude}>
                  Claude 로 정리하기
                </button>
              )}
            </div>
          )}
          {phase.kind === 'busy' && (
            <div className={s.row}>
              <p className={s.working}>Claude 가 대화를 노트로 정리하는 중</p>
              <button type="button" onClick={() => (abort.current?.abort(), setPhase({ kind: 'idle' }))}>
                멈추기
              </button>
            </div>
          )}
          {phase.kind === 'error' && <p className={clsx(s.callout, s.bad)}>{phase.message}</p>}
          <div className={s.row}>
            <button type="button" className={s.primary} disabled={!text.trim() || phase.kind === 'busy'} onClick={make}>
              노트 초안 만들기
            </button>
            <button type="button" onClick={() => (setOpen(false), setText(''), setPhase({ kind: 'idle' }))}>
              닫기
            </button>
          </div>
          <details className={n.prompt}>
            <summary>AI에게 줄 지침 보기</summary>
            <textarea ref={promptBox} className={s.code} readOnly value={prompt || `지침을 읽어 오지 못했어요. ${GUIDE_URL} 에서 직접 열어 주세요.`} aria-label="AI에게 줄 지침" />
          </details>
        </>
      )}
    </section>
  );
}
