'use client';

/**
 * 어디에 올릴까: 쓴 글을 블로그의 자리(글의 분류, 서재의 시리즈)에 놓습니다.
 *
 * 직접 고르면 바로 들어가고, AI 에게 맡기면 작업대로 요청문을 보내 받은 답을 검사한 뒤
 * 바뀐 곳(자리, 제목, 설명, 태그, 회차, 본문)을 보여 주고 '이대로 적용' 을 눌렀을 때만 넣습니다. 발행은 따로 누릅니다.
 *
 * 브라우저 속 AI 가 헤매지 않도록 이름을 고정해 둡니다. (skills/blog-editor-assistant/SKILL.md 와 맞춰 둘 것)
 *   section#place                       [data-current=자리 id 또는 비어 있음]
 *   button#place-{자리 id}               직접 고르기 (article, journal, study, review, series-typescript …)
 *   textarea#place-ask                  어디에 올릴지 한마디 (비워 두면 AI 가 고름)
 *   section#workbench-place             요청문과 답 칸 (Workbench 와 같은 이름)
 *   section#place-proposal              검사를 통과한 제안 [data-place=자리 id]
 *   button#place-apply-confirm          이대로 적용
 *   button#place-apply-cancel           버리기
 */
import { useMemo, useState } from 'react';
import Sheet from './Sheet';
import Workbench, { type WorkbenchResult } from './Workbench';
import { wordDiff } from '../lib/diff';
import { paragraphDiff, parsePlaceReply, placeName, placeRequestText, type Place, type PlaceInput, type PlaceProposal } from '../lib/place';
import s from '../write.module.css';

function Diff({ a, b }: { a: string; b: string }) {
  return (
    <p className={s.diff}>
      {wordDiff(a, b).map((p, i) => (p.kind === 'same' ? <span key={i}>{p.text}</span> : p.kind === 'del' ? <del key={i}>{p.text}</del> : <ins key={i}>{p.text}</ins>))}
    </p>
  );
}

export default function PlaceSheet({
  places,
  current,
  input,
  onPick,
  onApply,
  onClose,
}: {
  places: Place[];
  /** 지금 놓인 자리 id. 아직 안 정했으면 undefined */
  current?: string;
  /** 요청문에 넣을 지금 글 (열 때 한 번 읽습니다) */
  input: Omit<PlaceInput, 'places' | 'ask'>;
  onPick: (p: Place) => void;
  onApply: (p: PlaceProposal) => void;
  onClose: () => void;
}) {
  const [ask, setAsk] = useState('');
  const [proposal, setProposal] = useState<PlaceProposal | null>(null);
  const categories = places.filter((p) => p.kind === 'category');
  const series = places.filter((p) => p.kind === 'series');
  const request = useMemo(() => placeRequestText({ ...input, places, ask }), [input, places, ask]);

  const apply = (reply: string): WorkbenchResult => {
    const r = parsePlaceReply(reply, { places, body: input.body, title: input.title, description: input.description });
    if (!r.ok) return r;
    setProposal(r.proposal);
    return { ok: true, message: '검사를 통과했어요. 아래에서 바뀐 곳을 보고 이대로 적용을 눌러 주세요.' };
  };

  const pick = (p: Place) => (
    <li key={p.id}>
      <button type="button" id={`place-${p.id}`} data-place={p.id} className={s.placeBtn} aria-pressed={current === p.id} onClick={() => onPick(p)}>
        <b>{p.label}</b>
        <span>{p.kind === 'series' && p.seriesOrder ? `${p.seriesOrder}번째로` : p.hint}</span>
      </button>
    </li>
  );

  return (
    <Sheet title="어디에 올릴까" onClose={onClose} wide>
      <section id="place" data-current={current ?? ''} className={s.place}>
        <p className={s.hint}>직접 고르면 바로 들어가요. AI에게 맡기면 자리를 고르고 라이팅 스킬로 다듬어 제목, 설명, 태그까지 채워 줘요. 발행은 따로 눌러요.</p>

        <h3 className={s.visualHead}>글</h3>
        <ul className={s.placeList}>{categories.map(pick)}</ul>
        {series.length > 0 && (
          <>
            <h3 className={s.visualHead}>서재</h3>
            <ul className={s.placeList}>{series.map(pick)}</ul>
          </>
        )}

        <h3 className={s.visualHead}>AI에게 맡기기</h3>
        <label className={s.field}>
          <span>어디에 올릴지 한마디</span>
          <textarea id="place-ask" rows={2} value={ask} onChange={(e) => (setAsk(e.target.value), setProposal(null))} placeholder="예: 네트워크 시리즈에 넣어 줘. 비워 두면 AI가 골라요." />
        </label>
      </section>

      {proposal ? (
        <section id="place-proposal" data-place={proposal.place.id} className={s.workbench} aria-label="AI가 고른 자리와 바뀐 곳">
          <h3 className={s.visualHead}>
            {placeName(proposal.place)}
            {proposal.seriesOrder ? ` ${proposal.seriesOrder}번째` : ''}
          </h3>
          {proposal.why && <p className={s.hint}>{proposal.why}</p>}
          <dl className={s.placeMeta}>
            <dt>제목</dt>
            <dd>{input.title === proposal.title ? proposal.title : <Diff a={input.title} b={proposal.title} />}</dd>
            <dt>설명</dt>
            <dd>{input.description === proposal.description ? proposal.description || '없음' : <Diff a={input.description} b={proposal.description} />}</dd>
            <dt>태그</dt>
            <dd>{proposal.tags.map((t) => `#${t}`).join(' ') || '없음'}</dd>
          </dl>
          <div className={s.placeBody}>
            {paragraphDiff(input.body, proposal.body).map((c, i) =>
              c.kind === 'same' ? (
                <p key={i} className={s.hint}>
                  그대로인 문단 {c.count}개
                </p>
              ) : (
                <Diff key={i} a={c.before} b={c.after} />
              ),
            )}
          </div>
          <div className={s.row}>
            <button id="place-apply-confirm" type="button" className={s.primary} onClick={() => onApply(proposal)}>
              이대로 적용
            </button>
            <button id="place-apply-cancel" type="button" onClick={() => setProposal(null)}>
              버리기
            </button>
          </div>
          <p className={s.hint}>적용하기 전 판은 지난 판에 남겨 둬요.</p>
        </section>
      ) : (
        <Workbench id="place" request={request} onApply={apply} note={input.skill ? undefined : '이 기기에 라이팅 스킬이 아직 없어서 기본 규칙만 넣었어요.'} />
      )}
    </Sheet>
  );
}
