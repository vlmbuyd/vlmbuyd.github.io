'use client';
/**
 * 책꽂이에 가끔 놀러 오는 손님. 닫힌 책등이 많은 쪽에서만 잠깐 놀다가 사라집니다.
 * - 그네(swing): 펼친 카드 뒤에서 거미줄을 타고 나와 책등 앞을 크게 가로지른 뒤, 그대로 돌아가 카드 뒤로 숨습니다.
 * - 매달리기(hang): 책과 책 사이로 줄을 타고 내려와 흔들흔들하다가 휙 올라갑니다.
 * - 징검다리(hop): 헬멧 쓴 고양이가 책 뒤에서 머리를 내밀고, 책 위를 폴짝폴짝 건너가 다시 숨습니다. 밟힌 책은 살짝 눌립니다.
 * - 그림자(shade): 밤손님이 책 위에 확 나타나 눈빛만 켰다가 확 사라집니다.
 * - 밤손님(wander): 까마귀 떼가 모여 나타나, 종이 표창 던지기, 불 뿜기, 까마귀 떼가 되어 자리 옮기기 가운데 하나를 하고 떠납니다.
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
const SHADE_W = 66;
const NIGHT_W = 78;
/** 밤손님 그림의 세로 비율(NightGuest 의 viewBox) */
const NIGHT_H = (NIGHT_W * 146) / 124;
/** 처음 들어왔을 때 첫 손님이 오기까지, 그리고 책이 다 넘어간 뒤 다음 손님이 오기까지 기다리는 시간(ms) */
const FIRST = 120;
const AFTER_TURN = 1300;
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
  const roped = useRef(false);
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
        /** 곡선으로 움직이도록 길을 잘게 나눠 찍습니다. */
        const trace = (n: number, at: (t: number) => Keyframe) => Array.from({ length: n + 1 }, (_, k) => at(k / n));
        const smooth = (t: number) => t * t * (3 - 2 * t);
        type Spot = (t: number, i: number) => [number, number];
        /** 까마귀 떼를 한 길로 날립니다. 나아가는 쪽을 보고, 오르내리는 만큼 몸을 기울입니다. */
        const fly = (spot: Spot, ms: number, show: (t: number) => number, gap = 26) =>
          Promise.all(
            birds.map((b, i) =>
              play(
                b,
                trace(18, (t) => {
                  const [x, y] = spot(t, i);
                  const [nx, ny] = spot(Math.min(1, t + 0.02), i);
                  const [px, py] = spot(Math.max(0, t - 0.02), i);
                  const dx = nx - px;
                  const face = dx < 0 ? -1 : 1;
                  const tilt = Math.max(-34, Math.min(34, (Math.atan2(ny - py, Math.abs(dx) + 0.01) * 180) / Math.PI));
                  return { opacity: show(t), transform: `translate(${x}px, ${y}px) rotate(${tilt * face}deg) scale(${face}, 1)` };
                }),
                { duration: ms, delay: ((i * 5) % birds.length) * gap },
              ),
            ),
          );
        /** 소용돌이. u 가 1이면 멀리, 0이면 몸 가운데입니다. */
        const swirl = (u: number, i: number, x: number): [number, number] => {
          const r = 10 + (i % 4) * 7 + u ** 1.25 * (120 + ((i * 47) % 90));
          const a = i * 2.4 + u * 4.2;
          return [x + Math.cos(a) * r * 1.2, Math.sin(a) * r * 0.62 - 8 - u * 46];
        };
        const gather = (x: number) => fly((t, i) => swirl(1 - smooth(t), i, x), 1050, (t) => Math.min(1, t * 4, (1 - t) * 5));
        const scatter = (x: number) => fly((t, i) => swirl(smooth(t), i, x), 1350, (t) => Math.min(1, t * 8, (1 - t) * 2.4));
        /** 깃털 몇 장이 좌우로 흔들리며 늦게 내려앉습니다. */
        const shed = (x: number) =>
          el.querySelectorAll('[data-p=feather]').forEach((f, i) => {
            const from = x + (i - 3) * 17;
            void play(f, trace(14, (t) => ({ opacity: Math.min(0.9, t * 6, (1 - t) * 3), transform: `translate(${from + Math.sin(t * 7 + i) * 13}px, ${-46 + (i % 3) * 14 + t * 96}px) rotate(${Math.sin(t * 7 + i + 1) * 58 + 40}deg)` })), { duration: 1900 + (i % 3) * 260, delay: 160 + i * 90 });
          });
        const body = p('figure');
        const eyes = p('eyes');
        const arm = p('arm');
        const glint = () => play(eyes, [{ opacity: 0, transform: 'translate(65px, 56px) scale(.7)' }, { opacity: 1, transform: 'translate(65px, 56px) scale(1.22)', offset: 0.45 }, { opacity: 1, transform: 'translate(65px, 56px) scale(1)' }], { duration: 460, easing: 'ease-out' });
        // 까마귀 떼가 소용돌이치며 모여 사람이 됩니다.
        body!.style.left = '0px';
        void gather(0);
        await wait(900);
        await play(body, [{ opacity: 0, transform: 'scale(.86, .94)' }, { opacity: 1, transform: 'scale(1.03, .99)', offset: 0.6 }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'ease-out' });
        await glint();
        await wait(300);
        if (gone) return;
        let here = 0;
        const what = TRICKS[trick.current++ % TRICKS.length];
        if (what === 'stars') {
          const all = (name: string) => [...el.querySelectorAll(`[data-p=${name}]`)];
          const [stars, trails, hits] = [all('star'), all('trail'), all('hit')];
          // 팔을 크게 감았다가 휘두르면 초승달 모양 빛이 스치고, 표창이 부채꼴로 휘어 날아가 박힙니다.
          await play(arm, [{ transform: 'rotate(0)' }, { transform: 'rotate(-82deg)' }], { duration: 420, easing: 'cubic-bezier(.4,0,.3,1)' });
          void play(arm, [{ transform: 'rotate(-82deg)' }, { transform: 'rotate(30deg)', offset: 0.4 }, { transform: 'rotate(0)' }], { duration: 640, easing: 'cubic-bezier(.2,.8,.3,1)' });
          void play(p('slash'), [{ opacity: 0, transform: 'rotate(-54deg) scale(.7)' }, { opacity: 0.85, transform: 'rotate(-8deg) scale(1)', offset: 0.35 }, { opacity: 0, transform: 'rotate(16deg) scale(1.1)' }], { duration: 460, easing: 'ease-out' });
          await wait(90);
          const reach = room - NIGHT_W * 0.86 - 34;
          await Promise.all(
            stars.map(async (star, i) => {
              const x = reach * [0.96, 0.72, 0.9, 0.6, 0.82][i % 5];
              const y = [-74, -46, -14, 14, 34][i % 5];
              const bow = [-46, -34, -22, 26, 30][i % 5];
              const at = (t: number): [number, number] => [x * t, y * t + Math.sin(Math.PI * t) * bow];
              const delay = i * 85;
              const flight = { duration: 560, delay, easing: 'cubic-bezier(.2,.62,.45,1)' };
              void play(
                trails[i],
                trace(12, (t) => {
                  const [ax, ay] = at(Math.max(0, t - 0.34));
                  const [bx, by] = at(t);
                  return { opacity: Math.min(0.9, t * 5, (1 - t) * 4), transform: `translate(${ax}px, ${ay}px) rotate(${Math.atan2(by - ay, bx - ax)}rad) scaleX(${Math.hypot(bx - ax, by - ay) / 100})` };
                }),
                flight,
              );
              await play(star, trace(12, (t) => ({ opacity: 1, transform: `translate(${at(t)[0]}px, ${at(t)[1]}px) rotate(${t * 1260}deg)` })), flight);
              void play(hits[i], [{ opacity: 1, transform: `translate(${x}px, ${y}px) scale(.3)` }, { opacity: 0, transform: `translate(${x}px, ${y}px) scale(2.3) rotate(45deg)` }], { duration: 420, easing: 'ease-out' });
              await wait(620);
              await play(star, [{ opacity: 1, transform: `translate(${x}px, ${y}px) rotate(1260deg)` }, { opacity: 0, transform: `translate(${x}px, ${y + 16}px) rotate(1290deg)` }], { duration: 380, easing: 'ease-in' });
            }),
          );
        } else if (what === 'fire') {
          const reach = Math.min(1.25, (room - NIGHT_W * 0.66) / (NIGHT_W * 2.2));
          const embers = [...el.querySelectorAll('[data-p=ember]')];
          // 숨을 들이켜는 동안 불티가 입가로 모이고, 한 번에 길게 내뿜습니다.
          embers.slice(0, 8).forEach((e, i) => void play(e, [{ opacity: 0, transform: `translate(${44 + (i % 3) * 18}px, ${(i - 3.5) * 13}px)` }, { opacity: 1, offset: 0.4 }, { opacity: 0, transform: 'translate(4px, 0) scale(.4)' }], { duration: 560, delay: i * 40, easing: 'ease-in' }));
          await play(body, [{ transform: 'none', opacity: 1 }, { opacity: 1, transform: 'rotate(-7deg) scale(1.05)' }], { duration: 760, easing: 'cubic-bezier(.45,0,.4,1)' });
          void play(body, [{ opacity: 1, transform: 'rotate(-7deg) scale(1.05)' }, { opacity: 1, transform: 'rotate(5deg)' }], { duration: 260, easing: 'ease-out' });
          embers.forEach((e, i) => {
            const x = NIGHT_W * reach * (1 + ((i * 7) % 10) / 9);
            const up = 26 + ((i * 37) % 74);
            void play(e, trace(10, (t) => ({ opacity: Math.min(1, t * 6, (1 - t) * 2.2), transform: `translate(${x * (1 - (1 - t) ** 2)}px, ${(i % 4 ? -1 : 0.35) * up * t * t + Math.sin(t * 9 + i) * 7}px) scale(${1.15 - t * 0.7})` })), { duration: 1050 + (i % 4) * 160, delay: 160 + i * 82 });
          });
          await play(
            p('fire'),
            trace(24, (t) => {
              const grow = 1 - (1 - Math.min(1, t / 0.3)) ** 3;
              const fade = Math.max(0, (t - 0.72) / 0.28);
              // 다 내뿜은 불길은 입가를 떠나 앞으로 흘러가며 옅어집니다.
              return { opacity: Math.min(1, t * 9) * (1 - smooth(fade)), transform: `translateX(${fade * 58 * reach}px) scale(${reach * (0.06 + grow * 0.94 + Math.sin(t * 20) * 0.02)}, ${(0.16 + grow * 0.94 + Math.sin(t * 15) * 0.06) * (1 - fade * 0.5)})` };
            }),
            { duration: 2300 },
          );
          await play(body, [{ opacity: 1, transform: 'rotate(5deg)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-in-out' });
        } else {
          // 눈빛이 번쩍이면 까마귀 떼로 흩어져 책들 위로 물결처럼 흘러가고, 저쪽 끝에서 다시 사람이 됩니다.
          await glint();
          const to = Math.max(0, room - NIGHT_W * 1.12);
          const near = [...row.current!.querySelectorAll<HTMLElement>('[data-slot]:not([data-active])')];
          near.forEach((b, i) => void play(b, [0, 5, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px) skewX(${x * 0.5}deg)` })), { duration: 1500, delay: 240 + (atRight ? i : near.length - i) * 80, easing: 'ease-in-out', fill: 'none' }));
          void play(eyes, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 260 });
          void play(body, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.84, .96)' }], { duration: 420, easing: 'ease-in' });
          shed(0);
          await fly(
            (t, i) => {
              const u = smooth(t);
              const loose = Math.sin(Math.PI * t);
              return [to * u + Math.cos(i * 2.4) * (16 + loose * 44), Math.sin(i * 1.9) * (22 + loose * 26) - 12 - loose * 56 + Math.sin(t * 8 + i * 0.4) * 13 * loose];
            },
            1500,
            (t) => Math.min(1, t * 7, (1 - t) * 6),
            20,
          );
          if (gone) return;
          here = to;
          body!.style.left = to + 'px';
          await play(body, [{ opacity: 0, transform: 'scale(.86, .94)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' });
          await glint();
          await wait(520);
        }
        if (gone) return;
        void play(eyes, [{ opacity: 1 }, { opacity: 0 }], { duration: 340, delay: 220 });
        void play(body, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.86, .96)' }], { duration: 460, easing: 'ease-in' });
        shed(here);
        await scatter(here);
        await wait(900);
        delete el.dataset.on;
      },
    };

    (async () => {
      // 처음에는 들어오자마자 나와 살아 있는 책꽂이라는 걸 알립니다. 그다음부터는 책이 다 넘어간 뒤에 나오고, 가끔 건너뜁니다.
      await wait(visits.current ? AFTER_TURN : FIRST);
      while (!gone) {
        const where = side();
        if (where && !document.hidden && (visits.current === 0 || Math.random() < 0.7)) {
          const first = visits.current++ === 0;
          const names = (['swing', 'hop', 'hang', 'shade', 'wander'] as const).filter((n) => n !== last.current && (n === 'hang' || n === 'shade' || where.books.length > 1) && (n !== 'wander' || where.right - where.left > NIGHT_W * 1.7));
          const name = names[Math.floor(Math.random() * names.length)] ?? 'hang';
          last.current = name;
          // 안내 글이 옅어진 자리로 줄이 지나갑니다. 첫 손님은 기다리지 않고, 안내 글이 옅어지는 동안 함께 나옵니다.
          if (!roped.current && (name === 'swing' || name === 'hang')) {
            roped.current = true;
            visit.current();
            if (!first) await wait(420);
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
