'use client';

/**
 * 설정: 퇴고에 쓸 API 키와 모델, 라이팅 스킬을 읽는 방법.
 * 키와 토큰은 이 브라우저(localStorage)에만 두고 어디에도 올리지 않습니다.
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useOwner } from '@/app/maps/github';
import { API_KEY, MODEL_KEY, MODELS, readSetting } from '../lib/revise';
import { SKILL_TOKEN_KEY, loadSkillFromFiles, loadSkillFromGitHub, type Skill } from '../lib/skill';
import s from '../write.module.css';

function write(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function Secret({ id, label, storageKey, placeholder }: { id: string; label: string; storageKey: string; placeholder: string }) {
  const [has, setHas] = useState(false);
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => setHas(!!readSetting(storageKey)), [storageKey]);
  return (
    <div className={s.field}>
      <label htmlFor={id}>{label}</label>
      {has ? (
        <div className={s.row}>
          <span className={s.saved}>이 브라우저에 넣어 뒀어요</span>
          <button
            type="button"
            onClick={() => {
              write(storageKey, '');
              setHas(false);
              setMsg('지웠어요');
            }}
          >
            지우기
          </button>
        </div>
      ) : (
        <form
          className={s.row}
          onSubmit={(e) => {
            e.preventDefault();
            if (!value.trim()) return;
            if (write(storageKey, value.trim())) {
              setHas(true);
              setValue('');
              setMsg('넣어 뒀어요');
            } else setMsg('브라우저가 저장을 막고 있어요. 사생활 보호 모드인지 확인해 주세요.');
          }}
        >
          <input id={id} type="password" autoComplete="off" spellCheck={false} value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} />
          <button type="submit">넣기</button>
        </form>
      )}
      {msg && <p className={s.hint}>{msg}</p>}
    </div>
  );
}

export default function Settings({ skill, setSkill, onClose }: { skill: Skill | null; setSkill: (s: Skill) => void; onClose: () => void }) {
  const owner = useOwner();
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
            <h3>발행</h3>
            {owner.status === 'owner' ? (
              <p>GitHub 에 {owner.login} 계정으로 연결돼 있어요. 발행할 수 있어요.</p>
            ) : (
              <p>
                발행하려면 <Link href="/studio/">작업실</Link>에서 GitHub 토큰을 연결해 주세요. 글은 연결 없이도 이 기기에 저장돼요.
              </p>
            )}
          </section>

          <section className={s.group}>
            <h3>퇴고 (Claude API)</h3>
            <p className={s.hint}>
              요금은 이 키의 Anthropic API 계정으로 청구돼요. 고칠 문단과 앞뒤 문단, 라이팅 스킬 지침만 보내고, 지침은 캐시해서 두 번째부터는 싸게 읽혀요.
            </p>
            <Secret id="anthropic-key" label="Anthropic API 키" storageKey={API_KEY} placeholder="sk-ant-로 시작하는 키" />
            <div className={s.field}>
              <label htmlFor="model">모델</label>
              <select
                id="model"
                value={model}
                onChange={(e) => {
                  setModel(e.target.value);
                  write(MODEL_KEY, e.target.value);
                }}
              >
                {MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </section>

          <section className={s.group}>
            <h3>라이팅 스킬</h3>
            {skill ? (
              <p>
                {skill.from === 'github' ? `GitHub 의 writing-skill (${skill.version})` : '고른 폴더의 writing-skill'} 을 {new Date(skill.loadedAt).toLocaleString('ko-KR')} 에 읽어 뒀어요. 지침은 이 기기에만 있어요.
              </p>
            ) : (
              <p>아직 읽지 않았어요. 아래 두 방법 중 하나로 읽어 주세요.</p>
            )}
            <Secret id="skill-token" label="writing-skill 읽기 토큰 (선택)" storageKey={SKILL_TOKEN_KEY} placeholder="github_pat_ 로 시작하는 토큰" />
            <p className={s.hint}>
              writing-skill 저장소 하나에 Contents 읽기 권한만 준 fine-grained 토큰이면 충분해요. 비워 두면 작업실에 연결한 토큰으로 시도해요.
            </p>
            <div className={s.row}>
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
