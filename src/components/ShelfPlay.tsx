'use client';
/**
 * 책꽂이에 가끔 놀러 오는 손님. 닫힌 책등이 많은 쪽에서만 잠깐 놀다가 사라집니다.
 * - 그네(swing): 펼친 카드 뒤에서 거미줄을 타고 나와 책등 앞을 크게 가로지른 뒤, 그대로 돌아가 카드 뒤로 숨습니다.
 * - 매달리기(hang): 책과 책 사이로 줄을 타고 내려와 흔들흔들하다가 휙 올라갑니다.
 * - 징검다리(hop): 헬멧 쓴 고양이가 책 뒤에서 머리를 내밀고, 책 위를 폴짝폴짝 건너가 다시 숨습니다. 밟힌 책은 살짝 눌립니다.
 * 책이 넘어가면(turn) 하던 놀이를 멈추고 비켜 줍니다. 화면 밖이거나, 탭이 가려졌거나, 움직임 줄이기 설정이거나, 책등이 없는 좁은 화면이면 오지 않습니다.
 */
import { useEffect, useRef, type RefObject } from 'react';
import Doodle from './Doodle';
import WebGuest, { WebLine } from './WebGuest';
import s from './ShelfPlay.module.css';

/** 줄 길이와 손님 크기(px) */
const ROPE = 300;
const SWING_W = 58;
const HANG_W = 54;
const CAT_W = 54;
/** 책 위로 비워 둔 놀이터 높이(px). CSS 의 --yard 와 같습니다. */
const YARD = 60;

type Side = { left: number; right: number; books: HTMLElement[]; atRight: boolean };

export default function ShelfPlay({ row, turn, seen, onVisit }: { row: RefObject<HTMLDivElement | null>; turn: string; seen: boolean; onVisit: () => void }) {
  const swing = useRef<HTMLDivElement>(null);
  const swinger = useRef<HTMLDivElement>(null);
  const hang = useRef<HTMLDivElement>(null);
  const cat = useRef<HTMLDivElement>(null);
  const last = useRef('');
  const visits = useRef(0);
  const visit = useRef(onVisit);

  useEffect(() => {
    if (!seen || matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(max-width: 720px)').matches) return;
    let gone = false;
    const running = new Set<Animation>();
    const timers = new Set<number>();
    const wait = (ms: number) => new Promise<void>((done) => timers.add(window.setTimeout(done, ms)));
    const play = async (el: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      if (gone || !el) return;
      const a = el.animate(frames, { fill: 'forwards', ...options });
      running.add(a);
      await a.finished.catch(() => {});
    };
    const clear = () => {
      running.forEach((a) => a.cancel());
      running.clear();
    };

    /** 닫힌 책이 더 많은 쪽의 자리. 펼친 카드의 모서리부터 줄 끝까지입니다. */
    const side = (): Side | null => {
      const box = row.current;
      const open = box?.querySelector<HTMLElement>('[data-slot][data-active]');
      if (!box || !open) return null;
      const base = box.getBoundingClientRect();
      const card = open.getBoundingClientRect();
      const books = [...box.querySelectorAll<HTMLElement>('[data-slot]:not([data-active])')];
      const right = books.filter((b) => b.getBoundingClientRect().left > card.left);
      const left = books.filter((b) => !right.includes(b));
      const atRight = right.length >= left.length;
      const mine = atRight ? right : left;
      if (!mine.length) return null;
      return atRight ? { left: card.right - base.left, right: base.width, books: mine, atRight } : { left: 0, right: card.left - base.left, books: mine, atRight };
    };
    const centre = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return r.left + r.width / 2 - row.current!.getBoundingClientRect().left;
    };

    const games = {
      async swing({ left, right, atRight }: Side) {
        const wide = right - left;
        // 카드 쪽으로는 모서리 뒤에 완전히 숨을 만큼, 바깥쪽으로는 줄 끝을 넘지 않을 만큼 흔듭니다.
        const out = atRight ? 1 : -1;
        const inner = atRight ? left - SWING_W : right + SWING_W;
        const outer = atRight ? right - SWING_W * 0.55 : left + SWING_W * 0.55;
        const mid = (inner + outer) / 2;
        const deg = (Math.asin(Math.min(0.8, Math.abs(outer - inner) / 2 / ROPE)) * 180) / Math.PI;
        const drop = 120 + Math.random() * 60 + Math.min(40, wide * 0.1);
        const el = swing.current!;
        el.style.left = mid + 'px';
        el.style.top = drop - ROPE + 'px';
        swinger.current!.style.transform = `scaleX(${out})`;
        // 시계 방향으로 돌리면 아래 끝은 왼쪽으로 갑니다.
        const a = `rotate(${deg * out}deg)`;
        const b = `rotate(${-deg * out}deg)`;
        await play(el, [{ opacity: 1, transform: a }, { opacity: 1, transform: b }], { duration: 1350, easing: 'cubic-bezier(.45,.02,.55,.98)' });
        if (gone) return;
        swinger.current!.style.transform = `scaleX(${-out})`;
        await play(el, [{ opacity: 1, transform: b }, { opacity: 1, transform: a }], { duration: 1350, easing: 'cubic-bezier(.45,.02,.55,.98)' });
      },
      async hang({ left, right, books, atRight }: Side) {
        const spots = [...row.current!.querySelectorAll<HTMLElement>('[data-lines]')].map(centre);
        const first = Math.min(...books.map(centre));
        const end = Math.max(...books.map(centre));
        const edge = atRight ? left + HANG_W * 0.7 : right - HANG_W * 0.7;
        const near = spots.filter((x) => x > first - 40 && x < end + 40 && (atRight ? x > edge : x < edge));
        const x = near[Math.floor(Math.random() * near.length)] ?? first;
        const el = hang.current!;
        el.style.left = x + 'px';
        const top = 'translateY(-150px) rotate(0deg)';
        const y = 70 + Math.random() * 90;
        const at = (dy: number, r: number) => `translateY(${y + dy}px) rotate(${r}deg)`;
        const d = atRight ? 1 : -1;
        await play(el, [{ opacity: 1, transform: top }, { opacity: 1, transform: at(14, 1.4 * d), offset: 0.72 }, { opacity: 1, transform: at(0, 0) }], { duration: 1300, easing: 'cubic-bezier(.3,.7,.3,1)' });
        await play(el, [0, 3.4, 0, -2.8, 0, 1.6, 0].map((r) => ({ opacity: 1, transform: at(0, r * d), easing: 'ease-in-out' })), { duration: 2600 });
        await play(el, [{ opacity: 1, transform: at(0, 0) }, { opacity: 1, transform: at(12, 0), offset: 0.28 }, { opacity: 1, transform: top }], { duration: 760, easing: 'cubic-bezier(.5,0,.7,.4)' });
      },
      async hop({ books, atRight }: Side) {
        const path = atRight ? books : [...books].reverse();
        const stops = path.slice(0, 3);
        const el = cat.current!;
        const at = (x: number, y: number, r = 0, sy = 1) => ({ opacity: 1, transform: `translate(${x - CAT_W / 2}px, ${y}px) rotate(${r}deg) scaleY(${sy})` });
        const press = (b: HTMLElement) => void play(b, [{ transform: 'none' }, { transform: 'translateY(4px)' }, { transform: 'none' }], { duration: 340, easing: 'ease-out', fill: 'none' });
        let x = centre(stops[0]);
        await play(el, [at(x, YARD), at(x, 20)], { duration: 480, easing: 'cubic-bezier(.2,.8,.3,1)' });
        await play(el, [at(x, 20), at(x, 20, -7), at(x, 20, 7), at(x, 20)], { duration: 900, easing: 'ease-in-out' });
        await play(el, [at(x, 20), at(x, 0)], { duration: 240, easing: 'ease-out' });
        for (const book of stops.slice(1)) {
          if (gone) return;
          const next = centre(book);
          const lean = next > x ? 8 : -8;
          await play(el, [at(x, 0), { ...at(x, 3, 0, 0.88), offset: 0.2 }, { ...at((x + next) / 2, -14, lean, 1.05), offset: 0.6 }, { ...at(next, 0, 0, 1), offset: 0.9 }, at(next, 0)], { duration: 620, easing: 'ease-in-out' });
          press(book);
          await wait(320);
          x = next;
        }
        await play(el, [at(x, 0), { ...at(x, -5), offset: 0.3 }, at(x, YARD + 6)], { duration: 420, easing: 'ease-in' });
      },
    };

    (async () => {
      // 책이 다 넘어간 뒤에 나옵니다. 처음에는 위쪽 안내 글을 읽을 틈을 두고, 그다음부터는 가끔 건너뜁니다.
      await wait(visits.current ? 1300 : 3200);
      while (!gone) {
        const where = side();
        if (where && !document.hidden && (visits.current === 0 || Math.random() < 0.7)) {
          const names = (['swing', 'hop', 'hang'] as const).filter((n) => n !== last.current && (n === 'hang' || where.books.length > 1));
          const name = names[Math.floor(Math.random() * names.length)] ?? 'hang';
          last.current = name;
          // 안내 글이 옅어진 자리로 줄이 지나갑니다.
          if (!visits.current++) {
            visit.current();
            await wait(420);
            if (gone) return;
          }
          await games[name](where);
          clear();
        }
        await wait(5200 + Math.random() * 4200);
      }
    })();
    return () => {
      gone = true;
      timers.forEach((t) => window.clearTimeout(t));
      // 놀던 자리에서 갑자기 없어지지 않게 잠깐 옅어진 뒤 치웁니다.
      const guests = [swing.current, hang.current, cat.current];
      const fades = guests.map((el) => el?.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 160, fill: 'forwards' }));
      window.setTimeout(() => {
        clear();
        fades.forEach((f) => f?.cancel());
      }, 170);
    };
  }, [row, turn, seen]);

  return (
    <div className={s.stage} aria-hidden="true">
      <div className={s.air}>
        <div ref={swing} className={s.swing} style={{ height: ROPE, transformOrigin: '50% 0' }}>
          <WebLine len={ROPE} seed="shelf:swing" ink="var(--text-3)" />
          <div ref={swinger} className={s.guest} style={{ width: SWING_W, top: ROPE - 4 }}>
            <WebGuest name="spiderswing" ink="var(--graphite)" paper="var(--paper-raised)" />
          </div>
        </div>
        <div ref={hang} className={s.hang} style={{ transformOrigin: '50% -160px' }}>
          <WebLine len={ROPE} seed="shelf:hang" ink="var(--text-3)" />
          <div className={s.guest} style={{ width: HANG_W, top: ROPE - 3 }}>
            <WebGuest name="spiderhang" ink="var(--graphite)" paper="var(--paper-raised)" />
          </div>
        </div>
      </div>
      <div className={s.roof}>
        <div ref={cat} className={s.cat} style={{ width: CAT_W }}>
          <Doodle name="spacecat" part="plain" weight={6} ink="var(--graphite)" paper="var(--paper-raised)" tint="var(--pencil-ochre)" />
        </div>
      </div>
    </div>
  );
}
