'use client';
/**
 * 책꽂이에 가끔 놀러 오는 손님. 닫힌 책등이 많은 쪽에서만 잠깐 놀다가 사라집니다.
 * - 그네(swing): 펼친 카드 뒤에서 거미줄을 타고 나와 책등 앞을 크게 가로지른 뒤, 그대로 돌아가 카드 뒤로 숨습니다.
 * - 매달리기(hang): 책과 책 사이로 줄을 타고 내려와 흔들흔들하다가 휙 올라갑니다.
 * - 징검다리(hop): 헬멧 쓴 고양이가 책 뒤에서 머리를 내밀고, 책 위를 폴짝폴짝 건너가 다시 숨습니다. 밟힌 책은 살짝 눌립니다.
 * - 그림자(shade): 삿갓 쓴 밤손님이 책 위에 확 나타나 눈빛만 켰다가 확 사라집니다.
 * - 밤손님(wander): 새 떼가 모여 나타나, 종이 표창, 새 떼로 흩어지기, 불 뿜기 가운데 하나를 하고 떠납니다.
 * 책이 넘어가면(turn) 하던 놀이를 멈추고 비켜 줍니다. 화면 밖이거나, 탭이 가려졌거나, 움직임 줄이기 설정이거나, 책등이 없는 좁은 화면이면 오지 않습니다.
 */
import { useEffect, useRef, type RefObject } from 'react';
import Doodle from './Doodle';
import { Shade, Wanderer } from './NightGuest';
import WebGuest, { WebLine } from './WebGuest';
import s from './ShelfPlay.module.css';

/** 줄 길이와 손님 크기(px) */
const ROPE = 300;
const SWING_W = 58;
const HANG_W = 54;
const CAT_W = 54;
const SHADE_W = 88;
const NIGHT_W = 104;
/** 밤손님 그림의 세로 비율(NightGuest 의 viewBox) */
const NIGHT_H = (NIGHT_W * 146) / 124;
const TRICKS = ['stars', 'fire', 'flock'] as const;
/** 책 위로 비워 둔 놀이터 높이(px). CSS 의 --yard 와 같습니다. */
const YARD = 60;

type Side = { left: number; right: number; books: HTMLElement[]; atRight: boolean };

export default function ShelfPlay({ row, turn, seen, onVisit }: { row: RefObject<HTMLDivElement | null>; turn: string; seen: boolean; onVisit: () => void }) {
  const swing = useRef<HTMLDivElement>(null);
  const swinger = useRef<HTMLDivElement>(null);
  const hang = useRef<HTMLDivElement>(null);
  const cat = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const night = useRef<HTMLDivElement>(null);
  const trick = useRef(0);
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
      async shade({ books }: Side) {
        const el = shade.current!;
        const p = (name: string) => el.querySelector(`[data-p=${name}]`);
        const book = books[Math.floor(Math.random() * books.length)];
        el.style.left = centre(book) - SHADE_W / 2 + 'px';
        el.dataset.on = '';
        void play(el, [{ opacity: 1 }, { opacity: 1 }], { duration: 1 });
        void play(p('moon'), [{ opacity: 0 }, { opacity: 0.3 }], { duration: 260, easing: 'ease-out' });
        // 위에서 뚝 떨어지듯 한순간에 나타나 웅크립니다.
        void play(book, [{ transform: 'none' }, { transform: 'translateY(5px)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out', fill: 'none' });
        await play(p('body'), [{ opacity: 0, transform: 'translateY(-46px) scale(.5, 1.7)' }, { opacity: 1, transform: 'translateY(0) scale(1.16, .8)', offset: 0.55 }, { opacity: 1, transform: 'none' }], { duration: 210, easing: 'ease-out' });
        await wait(420);
        await play(p('eyes'), [{ opacity: 0 }, { opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 380 });
        await wait(1150);
        // 눈빛만 잠깐 남기고 가느다란 획이 되어 사라집니다.
        void play(p('moon'), [{ opacity: 0.3 }, { opacity: 0 }], { duration: 240, delay: 60 });
        await play(p('body'), [{ opacity: 1, transform: 'none' }, { opacity: 1, transform: 'scale(1.1, .82)', offset: 0.4 }, { opacity: 0, transform: 'translateY(-52px) scale(.06, 2)' }], { duration: 230, easing: 'ease-in' });
        delete el.dataset.on;
      },
      async wander({ left, right, atRight }: Side) {
        const el = night.current!;
        const out = atRight ? 1 : -1;
        const p = (name: string) => el.querySelector<HTMLElement>(`[data-p=${name}]`);
        const birds = [...el.querySelectorAll('[data-p=bird]')];
        const room = right - left;
        el.style.left = (atRight ? left + 2 : right - NIGHT_W - 2) + 'px';
        el.style.transform = `scaleX(${out})`;
        el.dataset.on = '';
        void play(el, [{ opacity: 1 }, { opacity: 1 }], { duration: 1 });
        /** 새가 흩어지는 곳. 책등 쪽 위로 부채처럼 퍼집니다. */
        const far = (i: number) => {
          const a = ((-168 + (i / (birds.length - 1)) * 150) * Math.PI) / 180;
          const d = 90 + ((i * 47) % 90);
          return `translate(${Math.cos(a) * d + 40}px, ${Math.sin(a) * d * 0.8}px)`;
        };
        const flock = (home: boolean, ms: number) =>
          Promise.all(
            birds.map((b, i) => {
              const mid = `translate(${Math.sin(i * 1.7) * 34}px, ${Math.cos(i * 2.3) * 40 - 14}px) scale(.9)`;
              const away = { opacity: 0, transform: far(i) + ' scale(.7)' };
              const path = [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 0.9, transform: mid, offset: 0.35 }, away];
              return play(b, home ? [away, { opacity: 0.9, transform: mid, offset: 0.65 }, path[0]] : path, { duration: ms, delay: (i % 6) * 42, easing: home ? 'ease-in' : 'cubic-bezier(.25,.6,.5,1)' });
            }),
          );
        const body = p('figure');
        const eyes = p('eyes');
        const arm = p('arm');
        // 새 떼가 모여 사람이 됩니다.
        void flock(true, 820);
        await wait(560);
        await play(body, [{ opacity: 0, transform: 'scale(.92, .96)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'ease-out' });
        await play(eyes, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
        await wait(480);
        if (gone) return;
        const what = TRICKS[trick.current++ % TRICKS.length];
        if (what === 'stars') {
          const stars = [...el.querySelectorAll('[data-p=star]')];
          await play(arm, [{ transform: 'rotate(0)' }, { transform: 'rotate(-58deg)' }], { duration: 260, easing: 'ease-out' });
          void play(arm, [{ transform: 'rotate(-58deg)' }, { transform: 'rotate(22deg)', offset: 0.45 }, { transform: 'rotate(0)' }], { duration: 420, easing: 'ease-out' });
          await wait(70);
          await Promise.all(
            stars.map((star, i) => {
              const x = room - NIGHT_W * 0.86 + 26;
              const y = (i - 1) * 46 - 18;
              return play(star, [{ opacity: 1, transform: 'translate(0, 0) rotate(0)' }, { opacity: 1, offset: 0.86 }, { opacity: 0, transform: `translate(${x}px, ${y}px) rotate(1080deg)` }], { duration: 620, delay: i * 95, easing: 'cubic-bezier(.2,.5,.6,1)' });
            }),
          );
          await wait(420);
        } else if (what === 'fire') {
          const fire = p('fire')!;
          const reach = Math.min(1, (room - NIGHT_W * 0.8) / (NIGHT_W * 2.24));
          // 숨을 들이켜 몸을 젖혔다가, 한 번에 길게 내뿜습니다.
          await play(body, [{ opacity: 1, transform: 'none' }, { opacity: 1, transform: 'rotate(-6deg) scale(1.03)' }], { duration: 520, easing: 'ease-in-out' });
          void play(body, [{ opacity: 1, transform: 'rotate(-6deg) scale(1.03)' }, { opacity: 1, transform: 'rotate(4deg)' }], { duration: 200, easing: 'ease-out' });
          const at = (x: number, y: number) => `scale(${x * reach}, ${y})`;
          await play(fire, [{ opacity: 0.4, transform: at(0.05, 0.2) }, { opacity: 0.95, transform: at(0.8, 0.8), offset: 0.2 }, { opacity: 0.95, transform: at(1, 1.06), offset: 0.36 }, { opacity: 0.95, transform: at(0.95, 0.92), offset: 0.5 }, { opacity: 0.95, transform: at(1.02, 1.08), offset: 0.64 }, { opacity: 0.8, transform: at(1, 0.9), offset: 0.8 }, { opacity: 0, transform: at(1.08, 0.45) }], { duration: 1500, easing: 'ease-out' });
          await play(body, [{ opacity: 1, transform: 'rotate(4deg)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-in-out' });
        } else {
          // 눈빛이 한 번 짙어지면 책들이 물결처럼 일렁이고, 곧 새 떼로 흩어집니다.
          void play(eyes, [{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }], { duration: 520 });
          const near = [...row.current!.querySelectorAll<HTMLElement>('[data-slot]:not([data-active])')];
          near.forEach((b, i) => void play(b, [0, 5, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px) skewX(${x * 0.5}deg)` })), { duration: 1300, delay: i * 90, easing: 'ease-in-out', fill: 'none' }));
          await wait(900);
        }
        if (gone) return;
        void play(eyes, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 160 });
        void play(body, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9, .97)' }], { duration: 360, easing: 'ease-in' });
        await flock(false, 1250);
        delete el.dataset.on;
      },
    };

    (async () => {
      // 책이 다 넘어간 뒤에 나옵니다. 처음에는 위쪽 안내 글을 읽을 틈을 두고, 그다음부터는 가끔 건너뜁니다.
      await wait(visits.current ? 1300 : 3200);
      while (!gone) {
        const where = side();
        if (where && !document.hidden && (visits.current === 0 || Math.random() < 0.7)) {
          const names = (['swing', 'hop', 'hang', 'shade', 'wander'] as const).filter((n) => n !== last.current && (n === 'hang' || n === 'shade' || where.books.length > 1) && (n !== 'wander' || where.right - where.left > NIGHT_W * 1.7));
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
      const guests = [swing.current, hang.current, cat.current, shade.current, night.current];
      const fades = guests.map((el) => el?.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 160, fill: 'forwards' }));
      window.setTimeout(() => {
        clear();
        fades.forEach((f) => f?.cancel());
        guests.forEach((el) => el?.removeAttribute('data-on'));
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
      <div className={s.ground}>
        <div ref={night} className={s.night} style={{ width: NIGHT_W, height: NIGHT_H }}>
          <Wanderer />
        </div>
      </div>
      <div className={s.roof}>
        <div ref={shade} className={s.shade} style={{ width: SHADE_W }}>
          <Shade />
        </div>
        <div ref={cat} className={s.cat} style={{ width: CAT_W }}>
          <Doodle name="spacecat" part="plain" weight={6} ink="var(--graphite)" paper="var(--paper-raised)" tint="var(--pencil-ochre)" />
        </div>
      </div>
    </div>
  );
}
