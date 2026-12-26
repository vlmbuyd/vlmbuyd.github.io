'use client';

/**
 * 설정: GitHub 토큰과 API 키(처음 설정과 같은 화면), 모델, 라이팅 스킬을 읽는 방법.
 * 키와 토큰은 이 브라우저(localStorage)에만 두고 어디에도 올리지 않습니다.
 */
import { useEffect, useRef, useState } from 'react';
import { CLAUDE_MODELS, claudeModel, desktop, quickUpdate, setClaudeModel, setQuickUpdate } from '@/lib/desktop';
import { MODEL_KEY, MODELS, readSetting } from '../lib/revise';
import { useLocalSkill, loadSkillFromFiles, loadSkillFromGitHub, type Skill } from '../lib/skill';
import s from '../write.module.css';
import Setup from './Setup';
import Choice from './Choice';

function write(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/** 앱에서만 보이는 설정 */
function DesktopSettings() {
  const [model, setModel] = useState(claudeModel);
  const [quick, setQuick] = useState(quickUpdate);
  const [version, setVersion] = useState('');
  useEffect(() => void window.studio.version().then(setVersion), []);
  return (
    <>
      <section className={s.group}>
        <h3>Claude</h3>
        <p className={s.hint}>이 Mac에 로그인한 Claude Code 계정으로 퇴고하고, 이야기하고, 썸네일과 본문 그림을 그려요. 쓰는 글과 글쓰기 지침을 함께 보내요.</p>
        <div className={s.field}>
          <span>모델</span>
          <Choice id="model" label="모델" size="md" value={model} options={CLAUDE_MODELS.map((m) => ({ value: m.value, label: m.label }))} onChange={(v) => (setModel(v), setClaudeModel(v))} />
        </div>
      </section>
      <section className={s.group}>
        <h3>발행</h3>
        <label className={s.check}>
          <input type="checkbox" checked={quick} onChange={(e) => (setQuick(e.target.checked), setQuickUpdate(e.target.checked))} />
          <span>이미 올라간 글을 고치면 확인 창 없이 바로 올리기</span>
        </label>
        <p className={s.hint}>새 글은 늘 확인 창을 거쳐요. 다른 곳에서 먼저 고친 글이면 덮어쓰지 않고 알려 줘요.</p>
      </section>
      <section className={s.group}>
        <h3>보관함</h3>
        <p className={s.hint}>쓰는 글의 마크다운 사본을 문서 폴더의 블로그 보관함에 남겨요. 앱이 없어도 열어 볼 수 있어요.</p>
        <div className={s.row}><button type="button" onClick={() => void window.studio.vault.open()}>폴더 열기</button></div>
        {version && <p className={s.hint}>6log {version} 버전</p>}
      </section>
    </>
  );
}

export default function Settings({ skill, setSkill, onClose }: { skill: Skill | null; setSkill: (s: Skill) => void; onClose: () => void }) {
  const [model, setModel] = useState(MODELS[0].id as string);
  const [skillMsg, setSkillMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const folder = useRef<HTMLInputElement>(null);
  useEffect(() => setModel(readSetting(MODEL_KEY) || MODELS[0].id), []);
  useEffect(() => {
    // 폴더 고르기는 표준 속성이 아니라 직접 붙입니다.
    folder.current?.setAttribute('webkitdirectory', '');
  }, []);

  const fromGitHub = async () => {
    setLoading(true);
    setSkillMsg('');
    const r = await loadSkillFromGitHub();
    setLoading(false);
    if (typeof r === 'string') setSkillMsg(r);
    else {
      setSkill(r);
      setSkillMsg(`불러왔어요 (${r.version})`);
    }
  };

  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !e.isComposing) onClose();
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);

  return (
    <div className={s.sheet} role="dialog" aria-modal="true" aria-label="설정">
      <div className={s.sheetCard}>
        <header className={s.panelHead}>
          <h2>설정</h2>
          <button type="button" className={s.close} onClick={onClose} aria-label="설정 닫기">
            ✕
          </button>
        </header>
        <div className={s.panelBody}>
          <section className={s.group}>
            <h3>연결</h3>
            <Setup always onSkill={setSkill} />
          </section>

          {desktop ? <DesktopSettings /> : <section className={s.group}>
            <h3>퇴고와 그림에 쓸 모델</h3>
            <p className={s.hint}>
              요금은 넣은 키의 Anthropic API 계정으로 청구돼요. 고칠 문단과 앞뒤 문단, 라이팅 스킬 지침만 보내고, 지침은 캐시해서 두 번째부터는 싸게 읽혀요.
            </p>
            <div className={s.field}>
              <span>모델</span>
              <Choice
                id="model"
                label="모델"
                size="md"
                value={model}
                options={MODELS.map((m) => ({ value: m.id, label: m.label }))}
                onChange={(v) => {
                  setModel(v);
                  write(MODEL_KEY, v);
                }}
              />
            </div>
          </section>}

          <section className={s.group}>
            <h3>라이팅 스킬</h3>
            {skill ? (
              <p>
                {skill.from === 'local' ? 'Mac에 설치한 writing 스킬' : skill.from === 'github' ? `GitHub 의 writing-skill (${skill.version})` : '고른 폴더의 writing-skill'} 을 {new Date(skill.loadedAt).toLocaleString('ko-KR')} 에 읽어 뒀어요. 지침은 이 기기에만 있어요.
              </p>
            ) : (
              <p>아직 읽지 않았어요. 아래 두 방법 중 하나로 읽어 주세요.</p>
            )}
            <p className={s.hint}>위 GitHub 토큰으로 읽어요. 토큰 없이 쓰려면 이 기기에 내려받은 writing-skill 폴더를 골라도 돼요.</p>
            <div className={s.row}>
              {desktop && <button type="button" onClick={async () => {
                const next = await useLocalSkill();
                if (next) setSkill(next);
                setSkillMsg(next ? 'Mac에 설치한 스킬을 다시 읽었어요.' : 'Mac에서 writing 스킬을 찾지 못했어요.');
              }}>Mac에서 불러오기</button>}
              <button type="button" onClick={fromGitHub} disabled={loading}>
                {loading ? '읽는 중' : 'GitHub 에서 불러오기'}
              </button>
              <button type="button" onClick={() => folder.current?.click()}>
                폴더에서 고르기
              </button>
              <input
                ref={folder}
                type="file"
                multiple
                hidden
                onChange={async (e) => {
                  if (!e.target.files?.length) return;
                  const r = await loadSkillFromFiles(e.target.files);
                  if (typeof r === 'string') setSkillMsg(r);
                  else {
                    setSkill(r);
                    setSkillMsg('폴더에서 읽었어요');
                  }
                  e.target.value = '';
                }}
              />
            </div>
            {skillMsg && <p className={s.hint}>{skillMsg}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
