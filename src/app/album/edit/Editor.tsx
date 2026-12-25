'use client';
/**
 * 사진첩 편집. 사진을 고르거나 붙여 넣거나 끌어다 놓으면 촬영 정보를 읽어 찍은 곳과 날로 나누어 놓고,
 * 올리기를 누르면 사진과 content/album.yaml 을 한 번의 커밋으로 올립니다. 작은 사진과 지도는 배포할 때 저절로 만들어집니다.
 */
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { commitFiles, connect, disconnect, OWNER, readFile, REPO, useOwner } from '@/app/maps/github';
import { applyAlbum, dayLabel, locate, plainAlt, readAlbum, type Cities, type Photo, type Place } from '@/lib/albumEdit';
import { Arrow } from '../Dial';
import { EMPTY, handed, loadDraft, saveDraft, type Draft, type NewPhoto } from './draft';
import PlaceField from './PlaceField';
import { madeHere, take } from './take';
import s from './edit.module.css';

const FILE = 'content/album.yaml';
type Thumbs = Record<string, { url: string; w: number; h: number }>;
type Shown = Photo & { fresh: boolean; url: string; ratio: number; taken?: string };

const why = (e: unknown) => (e instanceof Error ? e.message : '알 수 없는 까닭으로 멈췄어요.');

export default function Editor({ thumbs }: { thumbs: Thumbs }) {
  const owner = useOwner();
  return (
    <div className={s.page} data-writing-theme="dark">
      <header className={s.head}>
        <h1>사진첩 편집</h1>
        <Link href="/album/" className={s.quiet}>사진첩으로 <Arrow /></Link>
      </header>
      {owner.status === 'owner' ? <Desk thumbs={thumbs} /> : owner.status === 'unknown' || owner.status === 'checking' ? <p className={s.empty} role="status">토큰을 확인하는 중이에요.</p> : <Connect message={owner.status === 'error' ? owner.message : ''} />}
    </div>
  );
}

function Connect({ message }: { message: string }) {
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await connect(secret);
    setBusy(false);
  };
  return (
    <form className={s.connect} onSubmit={submit}>
      <h2>GitHub 연결</h2>
      <p>{OWNER} 계정의 토큰을 연결하면 사진을 더하고 고칠 수 있어요. 작업실에서 이미 연결했다면 다시 넣지 않아도 됩니다. 토큰은 이 브라우저에만 저장합니다.</p>
      <label className={s.field}>
        <span>Fine-grained 토큰</span>
        <input type="password" autoComplete="off" spellCheck="false" placeholder="github_pat_로 시작하는 토큰" value={secret} onChange={(e) => setSecret(e.target.value)} required />
      </label>
      {message && <p className={s.error} role="alert">{message}</p>}
      <button type="submit" className={s.solid} disabled={busy || !secret.trim()}>{busy ? '확인하는 중' : '연결하기'}</button>
    </form>
  );
}

function Desk({ thumbs }: { thumbs: Thumbs }) {
  const [base, setBase] = useState<{ places: Place[]; photos: Photo[] }>();
  const [draft, setDraft] = useState<Draft>();
  const [cities, setCities] = useState<Cities>();
  const [open, setOpen] = useState<string>();
  const [reading, setReading] = useState<{ done: number; all: number }>();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState('');
  const [over, setOver] = useState(false);
  const [urls] = useState(() => new Map<Blob, string>());
  const [sent] = useState(() => new Map<string, { url: string; ratio: number }>());
  const table = useRef<Promise<Cities>>(undefined);
  const busy = useRef(Promise.resolve());

  const urlOf = useCallback((blob: Blob) => {
    if (!urls.has(blob)) urls.set(blob, URL.createObjectURL(blob));
    return urls.get(blob)!;
  }, [urls]);
  const getCities = useCallback(() => (table.current ??= fetch('/album/cities.json').then((r) => r.json() as Promise<Cities>).then((c) => (setCities(c), c))), []);

  useEffect(() => {
    let live = true;
    Promise.all([readFile(FILE), loadDraft()])
      .then(([file, kept]) => {
        if (!live) return;
        if (!file) throw new Error('저장소에서 사진첩을 찾지 못했어요.');
        setBase(readAlbum(file.text));
        setDraft(kept ?? EMPTY);
        const wanted = new URLSearchParams(location.search).get('photo');
        if (wanted) setOpen(wanted);
      })
      .catch((e) => live && setError(why(e)));
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!draft) return;
    const t = setTimeout(() => saveDraft(draft).catch(() => setError('이 브라우저에 임시로 저장하지 못했어요. 올리기 전까지 화면을 닫지 말아 주세요.')), 300);
    return () => clearTimeout(t);
  }, [draft]);

  const places = useMemo(() => (base && draft ? [...base.places, ...draft.places.filter((p) => !base.places.some((q) => q.id === p.id))] : []), [base, draft]);
  const photos = useMemo<Shown[]>(() => {
    if (!base || !draft) return [];
    return [
      ...draft.added.map(({ blob, w, h, ...p }) => ({ ...p, fresh: true, url: urlOf(blob), ratio: w / h })),
      ...base.photos.map((p) => {
        const t = thumbs[p.src];
        const mine = sent.get(p.src);
        // 방금 올려 아직 배포되지 않은 사진은 저장소에서 바로 보여 줍니다.
        return { ...p, ...draft.edits[p.src], fresh: false, url: mine?.url ?? t?.url ?? `https://raw.githubusercontent.com/${OWNER}/${REPO}/main/public${p.src}`, ratio: mine?.ratio ?? (t ? t.w / t.h : 1) };
      }),
    ];
  }, [base, draft, thumbs, urlOf, sent]);

  // ── 사진 받기 ──
  const latest = useRef({ places, photos });
  useEffect(() => { latest.current = { places, photos }; });

  const receive = useCallback(async (files: File[]) => {
    setNote('');
    setError('');
    setReading({ done: 0, all: files.length });
    const cityTable = await getCities().catch(() => undefined);
    const seen = new Set(latest.current.photos.map((p) => p.src));
    const known = [...latest.current.places];
    const count = { added: 0, twin: 0, when: 0, where: 0, failed: [] as string[] };
    // 휴대폰의 기억 공간이 넘치지 않게 한 장씩 줄입니다.
    for (const [i, file] of files.entries()) {
      try {
        const { meta, src, blob, w, h } = await take(file);
        if (seen.has(src)) count.twin++;
        else {
          seen.add(src);
          const spot = meta.at && cityTable ? locate(meta.at, cityTable, known) : undefined;
          const place = spot?.place;
          const fresh = place && !known.some((p) => p.id === place.id) ? place : undefined;
          if (fresh) known.push(fresh);
          count.added++;
          if (meta.taken) count.when++;
          if (place) count.where++;
          const photo: NewPhoto = { src, alt: '', place: place?.id, date: meta.taken?.slice(0, 10), taken: meta.taken, blob, w, h };
          setDraft((d) => d && { ...d, added: [...d.added, photo], places: fresh ? [...d.places, fresh] : d.places });
        }
      } catch {
        count.failed.push(file.name);
      }
      setReading({ done: i + 1, all: files.length });
    }
    setReading(undefined);
    const lines = [];
    if (count.added) lines.push(count.when === count.added && count.where === count.added ? `${count.added}장을 찍은 곳과 날로 나누어 놓았어요.` : `${count.added}장 가운데 날짜는 ${count.when}장, 장소는 ${count.where}장에서 찾았어요.`);
    if (count.added && count.where < count.added) lines.push('아이폰에서 사진을 고를 때 옵션에서 위치를 켜면 장소까지 읽습니다.');
    if (count.twin) lines.push(`${count.twin}장은 이미 있는 사진이라 넣지 않았어요.`);
    setNote(lines.join(' '));
    if (count.failed.length) setError(`${count.failed.join(', ')} 파일은 열지 못했어요.`);
  }, [getCities]);

  const ready = !!draft && !!base;
  const add = useCallback((list: Iterable<File>) => {
    const files = [...list].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
    if (files.length) busy.current = busy.current.then(() => receive(files));
  }, [receive]);

  useEffect(() => {
    if (!ready) return;
    if (handed.files.length) add(handed.files.splice(0));
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])];
      if (files.length) { e.preventDefault(); add(files); }
    };
    const drag = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      setOver(e.type === 'dragover');
      if (e.type === 'drop') add(e.dataTransfer.files);
    };
    const leave = (e: DragEvent) => !e.relatedTarget && setOver(false);
    document.addEventListener('paste', paste);
    document.addEventListener('dragover', drag);
    document.addEventListener('drop', drag);
    document.addEventListener('dragleave', leave);
    return () => {
      document.removeEventListener('paste', paste);
      document.removeEventListener('dragover', drag);
      document.removeEventListener('drop', drag);
      document.removeEventListener('dragleave', leave);
    };
  }, [ready, add]);

  // ── 고치기 ──
  const change = useCallback((srcs: string[], next: Partial<Photo>, place?: Place) => {
    setDraft((d) => {
      if (!d || !base) return d;
      const edits = { ...d.edits };
      for (const was of base.photos) {
        if (!srcs.includes(was.src)) continue;
        const merged = { ...edits[was.src], ...next };
        // 처음 값으로 되돌린 칸은 고친 것으로 세지 않습니다.
        const left = Object.entries(merged).filter(([k, v]) => (v || undefined) !== was[k as keyof Photo]);
        if (left.length) edits[was.src] = Object.fromEntries(left);
        else delete edits[was.src];
      }
      const added = d.added.map((p) => (srcs.includes(p.src) ? { ...p, ...next } : p));
      const known = place && ![...base.places, ...d.places].some((p) => p.id === place.id);
      return { ...d, edits, added, places: known ? [...d.places, place] : d.places };
    });
  }, [base]);
  const rename = (id: string, name: string) => setDraft((d) => d && { ...d, places: d.places.map((p) => (p.id === id ? { ...p, name } : p)) });
  const remove = (p: Shown) => {
    setDraft((d) => d && (p.fresh ? { ...d, added: d.added.filter((q) => q.src !== p.src) } : { ...d, removed: d.removed.includes(p.src) ? d.removed.filter((q) => q !== p.src) : [...d.removed, p.src] }));
    if (p.fresh) setOpen(undefined);
  };

  // ── 묶기 ──
  const nameOf = useCallback((id?: string) => places.find((p) => p.id === id)?.name, [places]);
  const groups = useMemo(() => {
    const cut = (list: Shown[], by: (p: Shown) => string) => {
      const map = new Map<string, Shown[]>();
      for (const p of list) map.set(by(p), [...(map.get(by(p)) ?? []), p]);
      return [...map].map(([key, items]) => ({ key, items }));
    };
    const early = (a: Shown, b: Shown) => (a.taken ?? a.date ?? '9').localeCompare(b.taken ?? b.date ?? '9');
    return {
      fresh: cut(photos.filter((p) => p.fresh).sort(early), (p) => `${p.place ?? ''}|${p.date ?? ''}`),
      old: cut(photos.filter((p) => !p.fresh).sort((a, b) => (b.date ?? '0').localeCompare(a.date ?? '0')), (p) => `${p.place ?? ''}|${p.date?.slice(0, 7) ?? ''}`),
    };
  }, [photos]);
  const line = useMemo(() => [...groups.fresh, ...groups.old].flatMap((g) => g.items), [groups]);
  const current = line.find((p) => p.src === open);
  const move = (by: number) => {
    const next = line[line.findIndex((p) => p.src === open) + by];
    if (next) setOpen(next.src);
  };

  // ── 올리기 ──
  // 진짜 사진이 들어온 곳의 자리 그림은 함께 치웁니다.
  const sketches = useMemo(() => {
    const filled = new Set(draft?.added.map((p) => p.place).filter(Boolean));
    return base?.photos.filter((p) => p.sketch && filled.has(p.place) && !draft?.removed.includes(p.src)).map((p) => p.src) ?? [];
  }, [base, draft]);
  const tally = draft && { added: draft.added.length, edited: Object.keys(draft.edits).filter((k) => !draft.removed.includes(k)).length, removed: draft.removed.length };
  const dirty = !!tally && !!(tally.added + tally.edited + tally.removed);
  const words = tally && [tally.added && `${tally.added}장 더함`, tally.edited && `${tally.edited}장 고침`, tally.removed && `${tally.removed}장 뺌`].filter(Boolean).join(', ');

  const publish = async () => {
    if (!draft || !base || !tally) return;
    setError('');
    setNote('');
    setSaving('저장소를 확인하는 중');
    const used = new Set(photos.map((p) => p.place));
    const removed = [...draft.removed, ...sketches];
    const fill = (p: Photo) => p.alt?.trim() || plainAlt(nameOf(p.place), p.date);
    const added = [...draft.added].sort((a, b) => (a.taken ?? '9').localeCompare(b.taken ?? '9')).map(({ blob, w, h, taken, ...p }) => ({ ...p, alt: fill(p) }));
    const edits = Object.fromEntries(Object.entries(draft.edits).map(([src, e]) => [src, 'alt' in e ? { ...e, alt: fill({ ...base.photos.find((p) => p.src === src)!, ...e }) } : e]));
    const parts = [tally.added && `add ${tally.added} photo${tally.added > 1 ? 's' : ''}`, tally.edited && `edit ${tally.edited}`, removed.length && `remove ${removed.length}`].filter(Boolean).join(', ');
    let text = '';
    try {
      await commitFiles(
        `Update the album: ${parts}`,
        async (read) => {
          const now = await read(FILE);
          if (!now) throw new Error('저장소에서 사진첩을 찾지 못했어요.');
          text = applyAlbum(now, { places: places.filter((p) => used.has(p.id)), added, edits, removed });
          return [
            { path: FILE, text },
            ...draft.added.map((p) => ({ path: `public${p.src}`, blob: p.blob })),
            ...removed.filter((src) => madeHere(src) || src.startsWith('/photos/album/sketch-')).map((src) => ({ path: `public${src}` })),
          ];
        },
        (done, all) => setSaving(all && done < all ? `사진 올리는 중 ${done + 1}/${all}` : '사진첩에 적는 중'),
      );
      for (const p of draft.added) sent.set(p.src, { url: urlOf(p.blob), ratio: p.w / p.h });
      setBase(readAlbum(text));
      setDraft(EMPTY);
      setOpen(undefined);
      setNote('올렸어요. 사진첩에는 몇 분 뒤에 보입니다.');
      scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setError(why(e));
    }
    setSaving('');
  };

  if (!draft || !base) return <p className={error ? s.error : s.empty} role={error ? 'alert' : 'status'}>{error || '사진첩을 불러오는 중이에요.'}</p>;

  const tile = (p: Shown) => {
    const missing = [!p.place && '장소', !p.date && '날짜'].filter(Boolean).join(', ');
    const gone = draft.removed.includes(p.src);
    const state = gone ? '뺄 사진' : !p.fresh && draft.edits[p.src] ? '고침' : p.sketch ? '자리 그림' : missing && `${missing} 없음`;
    return (
      <li key={p.src} style={{ '--ratio': p.ratio } as React.CSSProperties} data-gone={gone || undefined}>
        <button type="button" aria-pressed={p.src === open} aria-label={`${p.alt || plainAlt(nameOf(p.place), p.date)}, 고치기`} onClick={() => setOpen(p.src === open ? undefined : p.src)}>
          <img src={p.url} alt="" loading="lazy" decoding="async" />
          {state && <span>{state}</span>}
        </button>
      </li>
    );
  };

  return (
    <>
      <div className={s.desk} data-open={current ? '' : undefined}>
        <div>
          <label className={s.drop} data-over={over || undefined} data-small={draft.added.length > 0 || undefined}>
            <input type="file" accept="image/*,.heic,.heif" multiple onChange={(e) => { add(e.target.files ?? []); e.target.value = ''; }} />
            <strong>{reading ? `사진을 읽는 중 ${reading.done}/${reading.all}` : over ? '여기에 놓으세요' : draft.added.length ? '사진 더 넣기' : '사진을 넣어 주세요'}</strong>
            <span>눌러서 고르거나, 붙여 넣거나, 끌어다 놓으면 찍은 날과 곳을 읽어 나누어 놓습니다. 위치 정보는 올릴 사진에서 지웁니다.</span>
            {reading && <i style={{ transform: `scaleX(${reading.done / reading.all})` }} />}
          </label>
          <p className={s.note} role="status">{note}</p>
          {error && <p className={s.error} role="alert">{error}</p>}

          {groups.fresh.map((g) => (
            <section key={g.key} className={s.group}>
              <header>
                <h2>{nameOf(g.items[0].place) ?? '장소를 모르는 사진'}</h2>
                <p>{[dayLabel(g.items[0].date) || '날짜를 모릅니다', `${g.items.length}장`].join(', ')}</p>
              </header>
              <details className={s.together}>
                <summary>{g.items.length > 1 ? `${g.items.length}장 함께 고치기` : '장소와 날짜 고치기'}</summary>
                <div>
                  <PlaceField places={places} fresh={draft.places} cities={cities} onNeed={getCities} value={g.items[0].place} onPick={(p) => change(g.items.map((x) => x.src), { place: p?.id }, p)} onRename={rename} />
                  <DateField value={g.items[0].date} onChange={(date) => change(g.items.map((x) => x.src), { date })} />
                </div>
              </details>
              <ul className={s.row}>{g.items.map(tile)}</ul>
            </section>
          ))}

          <h2 className={s.already}>사진첩에 있는 사진 <span>{base.photos.length}</span></h2>
          {groups.old.map((g) => (
            <section key={g.key} className={s.group} data-old="">
              <header>
                <h3>{nameOf(g.items[0].place) ?? '장소를 적지 않은 사진'}</h3>
                <p>{[dayLabel(g.items[0].date?.slice(0, 7)) || '날짜를 적지 않은 사진', `${g.items.length}장`].join(', ')}</p>
              </header>
              <ul className={s.row}>{g.items.map(tile)}</ul>
            </section>
          ))}
          <button type="button" className={s.cut} onClick={disconnect}>GitHub 연결 끊기</button>
        </div>

        {current && (
          <Sheet key={current.src} photo={current} gone={draft.removed.includes(current.src)} hint={plainAlt(nameOf(current.place), current.date)} onChange={(next, place) => change([current.src], next, place)} onRemove={() => remove(current)} onClose={() => setOpen(undefined)} onMove={move} first={line[0] === current} last={line.at(-1) === current}>
            <PlaceField places={places} fresh={draft.places} cities={cities} onNeed={getCities} value={current.place} onPick={(p) => change([current.src], { place: p?.id }, p)} onRename={rename} />
          </Sheet>
        )}
      </div>

      <div className={s.bar} data-on={dirty || undefined} inert={!dirty}>
        <p>
          <b>{words}</b>
          {sketches.length > 0 && <span>자리 그림 {sketches.length}장은 함께 치웁니다.</span>}
        </p>
        <button type="button" className={s.quiet} disabled={!!saving} onClick={() => { if (confirm('올리지 않은 사진과 고친 내용을 모두 버릴까요?')) { setDraft(EMPTY); setOpen(undefined); setNote(''); } }}>모두 버리기</button>
        <button type="button" className={s.solid} disabled={!!saving || !!reading} onClick={publish}>{saving || '사진첩에 올리기'}</button>
      </div>
    </>
  );
}

const DATE = /^\d{4}(-(0[1-9]|1[0-2])(-([0-2]\d|3[01]))?)?$/;
/** 주소창에서 옮겨 온 %EC%82.. 를 한글로 되돌립니다. */
const readable = (link: string) => {
  try {
    return decodeURI(link);
  } catch {
    return link;
  }
};

/** 아는 만큼만 적는 날짜. 다 적기 전에는 사진에 옮기지 않습니다. */
function DateField({ value = '', onChange }: { value?: string; onChange: (date?: string) => void }) {
  const [text, setText] = useState(value);
  const [was, setWas] = useState(value);
  if (was !== value) { setWas(value); setText(value); }
  const wrong = !!text && !DATE.test(text);
  return (
    <label className={s.field}>
      <span>날짜</span>
      <input
        inputMode="numeric" placeholder="2026-07-04" autoComplete="off" value={text} aria-invalid={wrong || undefined}
        onChange={(e) => {
          // 숫자만 쳐도 2026-07-04 모양이 됩니다.
          const raw = e.target.value;
          const digits = raw.replace(/\D/g, '').slice(0, 8);
          const next = raw.length < text.length ? raw : [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6)].filter(Boolean).join('-');
          setText(next);
        }}
        onBlur={() => !wrong && text !== value && onChange(text || undefined)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <small>{wrong ? '2026-07-04, 2026-07, 2026 가운데 하나로 적어 주세요.' : '달이나 해까지만 적어도 됩니다.'}</small>
    </label>
  );
}

function Sheet({ photo, gone, hint, onChange, onRemove, onClose, onMove, first, last, children }: { photo: Shown; gone: boolean; hint: string; onChange: (next: Partial<Photo>, place?: Place) => void; onRemove: () => void; onClose: () => void; onMove: (by: number) => void; first: boolean; last: boolean; children: React.ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      (document.activeElement as HTMLElement | null)?.blur(); // 적던 날짜를 먼저 옮깁니다.
      onClose();
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  });
  const link = photo.link ?? '';
  const [linkText, setLink] = useState(link);
  const badLink = !!linkText && !/^\/[^/]/.test(linkText);
  return (
    <aside className={s.sheet} aria-label="사진 고치기">
      <div className={s.tools}>
        <button type="button" className={s.round} onClick={() => onMove(-1)} disabled={first} aria-label="앞 사진"><Arrow back /></button>
        <button type="button" className={s.round} onClick={() => onMove(1)} disabled={last} aria-label="다음 사진"><Arrow /></button>
        <button type="button" className={s.quiet} onClick={onClose}>닫기</button>
      </div>
      <img src={photo.url} alt="" />
      <label className={s.field}>
        <span>코멘트</span>
        <textarea rows={2} value={photo.note ?? ''} onChange={(e) => onChange({ note: e.target.value || undefined })} />
      </label>
      {children}
      <DateField value={photo.date} onChange={(date) => onChange({ date })} />
      <label className={s.field}>
        <span>무엇이 보이는 사진인가요</span>
        <input value={photo.alt} placeholder={hint} onChange={(e) => onChange({ alt: e.target.value })} />
        <small>비워 두면 장소와 날짜로 적습니다.</small>
      </label>
      <label className={s.field}>
        <span>이어진 글 주소</span>
        <input value={linkText} placeholder="/diary/2026/" spellCheck="false" aria-invalid={badLink || undefined} onChange={(e) => { const v = readable(e.target.value.trim().replace(/^https?:\/\/vlmbuyd\.github\.io/, '')); setLink(v); if (!v || /^\/[^/]/.test(v)) onChange({ link: v || undefined }); }} />
        {badLink && <small>이 블로그의 주소만 이을 수 있어요. /posts/ 처럼 / 로 시작합니다.</small>}
      </label>
      <label className={s.check}>
        <input type="checkbox" checked={!!photo.cover} onChange={(e) => onChange({ cover: e.target.checked || undefined })} />
        <span>그달의 대표 사진으로 쓰기</span>
      </label>
      <button type="button" className={s.cut} onClick={onRemove}>{gone ? '다시 넣기' : photo.fresh ? '올리지 않기' : '사진첩에서 빼기'}</button>
    </aside>
  );
}
