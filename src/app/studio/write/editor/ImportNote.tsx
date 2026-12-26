'use client';

/**
 * 첫 화면의 '공부 대화로 노트 만들기'.
 * AI 사이드패널에서 받은 노트(또는 대화 전체)를 붙여 넣으면 이 기기에 새 초안을 만들어 엽니다.
 *
 * 공부 짝 지침과 책 본문은 http-study 저장소가 내놓습니다(https://vlmbuyd.github.io/http-study/study/).
 * 스터디판은 스터디원이 함께 쓰므로 거기에는 이 블로그 얘기가 없습니다.
 * 이 블로그로 옮기는 단계(메모 주소, 머리말 칸, 편집기 요청문)는 아래 BLOG_ADDON 에만 두고, 지침 뒤에 덧붙여 복사합니다.
 */
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { josa, useAIName } from '../lib/ai';
import { extractNote, noteFromConversation } from '../lib/importNote';
import { desktop } from '@/lib/desktop';
import { API_KEY, readSetting } from '../lib/revise';
import s from '../write.module.css';
import n from './import.module.css';

const STUDY = 'https://vlmbuyd.github.io/http-study/study/';
const GUIDE_URL = `${STUDY}guide.md`;
const BOOK_URL = `${STUDY}http-book.md`;
const MEMO_URL = 'https://vlmbuyd.github.io/studio/write/?new=&category=study&series=network&motif=network&color=sky';
/** 스터디판에서 정리한 노트를 이 블로그로 옮기는 단계. 공용 지침에는 두지 않고 여기서만 덧붙입니다. */
export const BLOG_ADDON = `## 내 블로그용 덧붙임 (공부 짝 지침보다 앞선다)

- 범위를 다 읽고 알릴 때 블로그 메모 시작 주소도 한 줄로 준다: ${MEMO_URL}
- "정리해줘" 때 메모는 블로그 편집기 탭(/studio/write)이 열려 있고 읽을 수 있으면 거기서 읽고, 아니면 붙여 넣어 달라고 한 번 묻는다. 편집기의 ⋯ → 마크다운 원문에서 복사할 수 있다.
- 노트 머리말에는 title, description, tags 다음에 이 네 줄을 넣는다.
  category: study
  series: network
  motif: network
  color: sky
- "내 말로 정리하면" 절과 "내 정리" 이름표는 두지 않는다. 내가 내 말로 설명한 문장은 그 내용이 나오는 절에 녹이고, 질문의 답은 \`**정리하면**\` 문단으로 닫는다.
- 노트를 건넨 뒤에는 이 한 줄만 덧붙인다: "블로그 /studio/write 첫 화면의 '공부 대화로 노트 만들기'에 붙여 넣으세요. 그다음 편집기의 퇴고와 ⋯ → 썸네일이 요청문을 만들어 주니 그 요청문을 이 대화에 붙여 넣어 주세요."
- 내가 편집기의 요청문(퇴고, 썸네일, 그림)을 붙여 넣으면 요청문을 끝까지 읽고 요청문이 말하는 모양의 JSON 하나만 답한다. 요청문 안의 라이팅 스킬 지침과 그림 규칙이 앞서고, \`<keep>\` 문장은 한 글자도 바꾸지 않는다.
- 개념 지도나 본문 그림은 내가 부탁할 때만 만든다. 편집기에서 그 문단에 \`/그림\` 으로 요청문을 만들어 붙여 넣으라고 안내한다. 개념 지도는 관계도(graph)를 고르게 한다.
`;
const startText = (range: string) => `${STUDY} 읽고 ${range.trim() || '2주차'} 공부할 거야. 그 페이지의 공부 짝 지침대로 해 줘.\n\n${BLOG_ADDON}`;

/** 스터디판 형식 노트(머리말에 title, description, tags 만)에 이 블로그의 공부 노트 칸을 채웁니다. */
function withStudyMeta(note: { frontMatter: string; body: string }) {
  let fm = note.frontMatter;
  const isStudy = /^## 책 내용 정리\s*$/m.test(note.body) || /vlmbuyd\.github\.io\/http-study\//.test(note.body);
  if (!isStudy) return note;
  for (const [k, v] of [['category', 'study'], ['series', 'network'], ['motif', 'network'], ['color', 'sky']] as const) {
    if (!new RegExp(`^${k}:`, 'm').test(fm)) fm = fm.replace(/\s*$/, '') + `\n${k}: ${v}`;
  }
  return { ...note, frontMatter: fm };
}

type Phase = { kind: 'idle' } | { kind: 'raw' } | { kind: 'busy' } | { kind: 'error'; message: string };

export default function ImportNote({ onNote }: { onNote: (note: { frontMatter: string; body: string }) => Promise<void> }) {
  const name = useAIName();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const [copied, setCopied] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const promptBox = useRef<HTMLTextAreaElement>(null);
  const [hasKey, setHasKey] = useState(false);
  useEffect(() => setHasKey(desktop || !!readSetting(API_KEY)), [phase.kind]);
  const [range, setRange] = useState('2주차');
  const [prompt, setPrompt] = useState('');
  useEffect(() => {
    const ctl = new AbortController();
    fetch(GUIDE_URL, { signal: ctl.signal })
      .then((r) => (r.ok ? r.text() : ''))
      .then((t) => setPrompt(t ? `${t.trimEnd()}\n\n${BLOG_ADDON}` : ''))
      .catch(() => {});
    return () => ctl.abort();
  }, []);

  const copyText = (t: string) => navigator.clipboard.writeText(t).catch(() => {});

  const copyPrompt = async () => {
    if (!prompt) return copyText(startText(range));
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
    if (note) return onNote(withStudyMeta(note));
    setPhase({ kind: 'raw' });
  };

  const viaAI = async () => {
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setPhase({ kind: 'busy' });
    try {
      await onNote(withStudyMeta(await noteFromConversation(text, prompt, ctl.signal)));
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
      {(!desktop || open) && <ol className={n.steps}>
        <li>
          책을 읽기 전에 범위를 적고 <b>공부 시작 문장 복사</b> 를 눌러 AI 대화창에 붙여 넣어요. 스터디판 주소와 이 블로그로 옮기는 단계가 함께 들어가요. 스터디판의 시작 단추는 스터디원 모두가 쓰는 공용이라 블로그 얘기가 없어요. 그다음 편하게 묻고, 끝나면 <b>정리해줘</b> 라고 보내요.
          <div className={s.row}>
            <input value={range} onChange={(e) => setRange(e.target.value)} aria-label="공부할 범위" placeholder="2주차, 3장, URL과 상대 경로" />
            <button type="button" onClick={() => copyText(startText(range)).then(() => (setCopied(true), setTimeout(() => setCopied(false), 2400)))}>
              {copied ? '복사했어요' : '공부 시작 문장 복사'}
            </button>
            <button type="button" onClick={copyPrompt}>
              지침 전체 복사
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
              <b>브라우저 확장</b>: 위의 공부 시작 문장 복사가 가장 확실해요. 범위만 바꿔 쓰면 돼요.
            </li>
            <li>
              <b>Claude Code, Codex</b>: http-study 저장소를 열고 <b>2장 공부할 거야</b> 라고 말하면 돼요. 정리한 노트는 http-study 의 study-log 에 남아요. 이 블로그 저장소에서 AI에게 그 노트를 가져와 올려 달라고 하면 blog-writing 스킬이 초안으로 옮겨요.
            </li>
          </ul>
        </li>
        <li>AI가 준 코드 블록을 복사해 여기에 붙여 넣으면 study 초안이 만들어져요. 대화를 통째로 붙여 넣어도 돼요.</li>
      </ol>}

      {open && (
        <>
          <textarea
            className={clsx(n.paste, s.code)}
            value={text}
            onChange={(e) => (setText(e.target.value), phase.kind !== 'busy' && setPhase({ kind: 'idle' }))}
            placeholder={'---\ntitle: "..."\ntags: [...]\n---\n## 책 내용 정리\n...'}
            aria-label="AI가 정리한 노트나 대화"
            spellCheck={false}
          />
          {phase.kind === 'raw' && (
            <div className={s.callout}>
              <p>노트 형식이 아니라 대화로 보여요. {desktop ? `대화 전체를 ${name}에 보내 노트로 정리할까요?` : hasKey ? 'Claude에게 지침대로 정리해 달라고 할까요? 요금은 처음 설정에 넣은 API 키로 나가요.' : '대화하던 AI에게 지침을 붙여 넣어 정리를 받거나, 처음 설정에서 Anthropic API 키를 넣으면 여기서 바로 정리할 수 있어요.'}</p>
              {hasKey && prompt && (
                <button type="button" onClick={viaAI}>
                  {josa(name, ['으로', '로'])} 정리하기
                </button>
              )}
            </div>
          )}
          {phase.kind === 'busy' && (
            <div className={s.row}>
              <p className={s.working}>{josa(name, ['이', '가'])} 대화를 노트로 정리하는 중</p>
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
            <button type="button" onClick={() => (abort.current?.abort(), setOpen(false), setText(''), setPhase({ kind: 'idle' }))}>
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
