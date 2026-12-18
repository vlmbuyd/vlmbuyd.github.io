'use client';

/**
 * 설정: GitHub 토큰과 API 키(처음 설정과 같은 화면), 모델, 라이팅 스킬을 읽는 방법.
 * 키와 토큰은 이 브라우저(localStorage)에만 두고 어디에도 올리지 않습니다.
 */
import { useEffect, useRef, useState } from 'react';
import { MODEL_KEY, MODELS, readSetting } from '../lib/revise';
import { loadSkillFromFiles, loadSkillFromGitHub, type Skill } from '../lib/skill';
import s from '../write.module.css';
import Setup from './Setup';

function write(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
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

          <section className={s.group}>
            <h3>퇴고와 그림에 쓸 모델</h3>
            <p className={s.hint}>
              요금은 넣은 키의 Anthropic API 계정으로 청구돼요. 고칠 문단과 앞뒤 문단, 라이팅 스킬 지침만 보내고, 지침은 캐시해서 두 번째부터는 싸게 읽혀요.
            </p>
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
            <p className={s.hint}>위 GitHub 토큰으로 읽어요. 토큰 없이 쓰려면 이 기기에 내려받은 writing-skill 폴더를 골라도 돼요.</p>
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
