'use client';
/**
 * 화면 아래에 잠깐 떠오르는 쪽지. 어디서든 toast('…') 를 부르면 하나만 떠오르고, 다시 부르면 처음부터 셉니다.
 * 화면 낭독기에는 늘 자리에 있는 status 영역이 읽어 줍니다.
 */
import { useEffect, useRef, useState } from 'react';
import SketchFrame from './sketch/SketchFrame';
import s from './Toast.module.css';

const EVENT = 'site:toast';
const STAY = 2800;
type Note = { text: string; detail?: string; id: number };
let count = 0;

export const toast = (text: string, detail?: string) => window.dispatchEvent(new CustomEvent<Note>(EVENT, { detail: { text, detail, id: ++count } }));

export default function Toaster() {
  const [note, setNote] = useState<Note | null>(null);
  const [open, setOpen] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    const show = (e: Event) => {
      window.clearTimeout(timer.current);
      setNote((e as CustomEvent<Note>).detail);
      setOpen(true);
      timer.current = window.setTimeout(() => setOpen(false), STAY);
    };
    window.addEventListener(EVENT, show);
    return () => {
      window.removeEventListener(EVENT, show);
      window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <div className={s.area} role="status" aria-live="polite">
      {note && (
        <div key={note.id} className={s.note} data-open={open} onTransitionEnd={(e) => !open && e.target === e.currentTarget && setNote(null)}>
          <SketchFrame seed={`toast:${note.text}`} radius={18} fill className={s.frame} />
          <svg className={s.check} viewBox="0 0 40 40" aria-hidden="true">
            <path pathLength={1} d="M20 4.500C10 3.500 4 11 4.500 20.500C5 30 12 36 21 35.500C30 35 36 28 35.500 19C35 10.500 29 5 19 4.800" />
            <path pathLength={1} d="M12.500 20.500L18.500 26.500L28.500 13.500" />
          </svg>
          <p>
            <strong>{note.text}</strong>
            {note.detail && <span>{note.detail}</span>}
          </p>
        </div>
      )}
    </div>
  );
}
