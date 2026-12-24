'use client';
/**
 * 책꽂이에 가끔 놀러 오는 손님. 닫힌 책등이 많은 쪽에서만 잠깐 놀다가 사라집니다.
 * - 그네(swing): 펼친 카드 뒤에서 거미줄을 타고 나와 책등 앞을 크게 가로지른 뒤, 그대로 돌아가 카드 뒤로 숨습니다.
 * - 매달리기(hang): 책과 책 사이로 줄을 타고 내려와 흔들흔들하다가 휙 올라갑니다.
 * - 징검다리(hop): 헬멧 쓴 고양이가 책 뒤에서 머리를 내밀고, 책 위를 폴짝폴짝 건너가 다시 숨습니다. 밟힌 책은 살짝 눌립니다.
 * - 마법사(wizard): 꼬마 마법사가 지팡이를 타고 별가루를 흘리며 휘어 들어와, 지팡이 끝에서 색연필 별을 쏘아 올려 낙서 고리와 조각으로 터뜨립니다.
 *   마법이 닿은 책등은 환해지며 둥실 떠올랐다 내려앉고, 마법사는 펼친 카드 뒤로 쏜살같이 날아가 사라집니다.
 *   주소 끝에 #wizard 를 붙이면 마법사만 옵니다.
 * - 고무 인간(rubber): 팔이 먼저 쭉 늘어나 책 윗단을 붙잡고 그 힘으로 튕겨 들어옵니다. 주먹으로 바닥을 짚고 웅크려 김을 뿜으며 달아올랐다가,
 *   팔을 뒤로 길게 늘려 펼친 카드의 옆면을 때리고, 김만 남기고 사라집니다. 허공에 남은 밀짚모자는 바깥에서 늘어난 팔이 채 갑니다.
 *   주소 끝에 #rubber 를 붙이면 고무 인간만 옵니다.
 * 책이 넘어가면(turn) 하던 놀이를 멈추고 비켜 줍니다. 화면 밖이거나, 탭이 가려졌거나, 움직임 줄이기 설정이거나, 책등이 없는 좁은 화면이면 오지 않습니다.
 */
import { useEffect, useRef, type RefObject } from 'react';
import Doodle from './Doodle';
import Rubber, { RUBBER_FOOT, RUBBER_SHOULDER } from './Rubber';
import Wizard, { WIZARD_BOX, WIZARD_TAIL, WIZARD_TIP } from './Wizard';
import WebGuest, { WebLine } from './WebGuest';
import s from './ShelfPlay.module.css';

/** 줄 길이와 손님 크기(px) */
const ROPE = 300;
const SWING_W = 58;
const HANG_W = 54;
const CAT_W = 54;
/** 마법사는 지팡이까지 쳐도 책등 몇 권 너비만큼, 다른 손님만큼 작게 둡니다. */
const MAGE_W = 74;
const GUM_W = 84;
/** 처음 들어왔을 때 첫 손님이 오기까지, 그리고 책이 다 넘어간 뒤 다음 손님이 오기까지 기다리는 시간(ms) */
const FIRST = 120;
const AFTER_TURN = 1300;
/** 책 위로 비워 둔 놀이터 높이(px). CSS 의 --yard 와 같습니다. */
const YARD = 60;

type Side = { left: number; right: number; books: HTMLElement[]; atRight: boolean };

export default function ShelfPlay({ row, turn, seen, onVisit }: { row: RefObject<HTMLDivElement | null>; turn: string; seen: boolean; onVisit: () => void }) {
  const swing = useRef<HTMLDivElement>(null);
  const swinger = useRef<HTMLDivElement>(null);
  const hang = useRef<HTMLDivElement>(null);
  const cat = useRef<HTMLDivElement>(null);
  const mage = useRef<HTMLDivElement>(null);
  const gum = useRef<HTMLDivElement>(null);
  const last = useRef('');
  const visits = useRef(0);
  const roped = useRef(false);
  const visit = useRef(onVisit);

  useEffect(() => {
    if (!seen || matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(max-width: 720px)').matches) return;
    let gone = false;
    const only = (['wizard', 'rubber'] as const).find((n) => location.hash === '#' + n);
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
      async wizard({ left, right, books, atRight }: Side) {
        const el = mage.current!;
        const p = (name: string) => el.querySelector<HTMLElement>(`[data-p=${name}]`);
        const all = (name: string) => [...el.querySelectorAll<HTMLElement>(`[data-p=${name}]`)];
        // 닫힌 책 쪽의 바깥 끝을 바닥의 한 점(0, 0)으로 두고, 안쪽(펼친 카드 쪽)을 +x, 위를 -y 로 셉니다.
        const room = right - left;
        const high = el.parentElement!.getBoundingClientRect().height;
        const outer = atRight ? right : left;
        const toward = atRight ? -1 : 1;
        el.style.left = outer + 'px';
        el.style.transform = `scaleX(${toward})`;
        el.dataset.on = '';
        void play(el, [{ opacity: 1 }, { opacity: 1 }], { duration: 1 });
        const local = (b: HTMLElement) => (centre(b) - outer) * toward;

        const figure = p('figure')!;
        const glow = p('glow');
        const sparks = all('spark');
        const trace = (n: number, at: (t: number) => Keyframe) => Array.from({ length: n + 1 }, (_, k) => at(k / n));
        type Pt = [number, number];
        const bez = (a: Pt, b: Pt, c: Pt, d: Pt) => (t: number): Pt => {
          const u = 1 - t;
          return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]) as Pt;
        };
        /** 그림 가운데에서 본 viewBox 의 한 점. 몸이 기울면 함께 돕니다. */
        const scale = MAGE_W / WIZARD_BOX.w;
        const from = (q: { x: number; y: number }, deg: number): Pt => {
          const dx = (q.x - WIZARD_BOX.x - WIZARD_BOX.w / 2) * scale;
          const dy = (q.y - WIZARD_BOX.y - WIZARD_BOX.h / 2) * scale;
          const r = (deg * Math.PI) / 180;
          return [dx * Math.cos(r) - dy * Math.sin(r), dx * Math.sin(r) + dy * Math.cos(r)];
        };
        const pose = ([x, y]: Pt, deg: number, extra = ''): Keyframe => ({ opacity: 1, transform: `translate(${x}px, ${y}px) rotate(${deg}deg)${extra}` });
        /** 길을 따라 날며, 가는 쪽으로 몸을 기울이고 지팡이 꼬리에서 별가루를 흘립니다. */
        const fly = async (path: (t: number) => Pt, duration: number, ease: (t: number) => number, fade = false) => {
          const tilt = (t: number) => {
            const [ax, ay] = path(Math.max(0, t - 0.02));
            const [bx, by] = path(Math.min(1, t + 0.02));
            return Math.max(-26, Math.min(26, (Math.atan2(by - ay, bx - ax) * 180) / Math.PI));
          };
          sparks.forEach((sp, i) => {
            const u = (i + 0.5) / sparks.length;
            const t = ease(u);
            const [x, y] = path(t);
            const [tx, ty] = from(WIZARD_TAIL, tilt(t));
            const sx = x + tx + ((i * 37) % 9) - 4;
            const sy = y + ty + ((i * 23) % 9) - 4;
            void play(sp, [{ opacity: 0, transform: `translate(${sx}px, ${sy}px) scale(.4)` }, { opacity: 1, transform: `translate(${sx}px, ${sy}px) scale(1.25) rotate(20deg)`, offset: 0.18 }, { opacity: 0, transform: `translate(${sx - 6}px, ${sy + 16}px) scale(.2) rotate(110deg)` }], { duration: 760, delay: u * duration, easing: 'ease-out' });
          });
          await play(figure, trace(30, (u) => ({ ...pose(path(ease(u)), tilt(ease(u))), opacity: fade ? Math.min(1, (1 - u) * 3) : 1 })), { duration, easing: 'linear' });
        };
        const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
        const easeIn = (t: number) => t * t * t;

        // 바깥에서 지팡이를 타고 크게 휘어 들어와, 닫힌 책들 위에 멈춰 섭니다.
        const hover: Pt = [Math.max(MAGE_W * 0.7, room * 0.26), -(high - YARD) + 46];
        await fly(bez([-MAGE_W, -high + 18], [hover[0] * 0.3, -high * 0.12], [hover[0] * 0.9, hover[1] + 50], hover), 1150, easeInOut);
        await play(figure, [0, -5, 0, -3, 0].map((dy) => pose([hover[0], hover[1] + dy], 0)), { duration: 620, easing: 'ease-in-out' });
        if (gone) return;

        // 지팡이 끝을 치켜들면 구슬이 부풀며 빛나고, 빛 덩이가 별가루 꼬리를 끌며 책 위로 날아가 터집니다.
        const lift = -18;
        await Promise.all([
          play(figure, [pose(hover, 0), pose([hover[0] - 3, hover[1] + 2], lift)], { duration: 300, easing: 'cubic-bezier(.3,.7,.3,1)' }),
          play(glow, [{ opacity: 0.55, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.9)' }], { duration: 300, easing: 'ease-out' }),
        ]);
        await wait(120);
        if (gone) return;
        const [ox, oy] = from(WIZARD_TIP, lift);
        const start: Pt = [hover[0] - 3 + ox, hover[1] + 2 + oy];
        const blast: Pt = [Math.min(room - 70, Math.max(start[0] + 70, room * 0.66)), -high * 0.5];
        const arc = bez(start, [start[0] + 40, start[1] - 50], [blast[0] - 10, blast[1] - 40], blast);
        const shot = { duration: 460, easing: 'cubic-bezier(.35,.1,.5,1)' };
        void play(glow, [{ opacity: 1, transform: 'scale(1.9)' }, { opacity: 0.55, transform: 'scale(1)' }], { duration: 500, easing: 'ease-in' });
        void play(
          p('streak'),
          trace(16, (t) => {
            const [ax, ay] = arc(Math.max(0, t - 0.3));
            const [bx, by] = arc(t);
            return { opacity: Math.min(0.95, t * 6, (1 - t) * 6 + 0.2), transform: `translate(${ax}px, ${ay}px) rotate(${Math.atan2(by - ay, bx - ax)}rad) scaleX(${Math.hypot(bx - ax, by - ay) / 100})` };
          }),
          shot,
        );
        await play(p('comet'), trace(16, (t) => ({ opacity: 1, transform: `translate(${arc(t)[0]}px, ${arc(t)[1]}px) scale(${0.7 + t * 0.6})` })), shot);
        void play(p('streak'), [{ opacity: 0.6 }, { opacity: 0 }], { duration: 160 });
        void play(p('comet'), [{ opacity: 1, transform: `translate(${blast[0]}px, ${blast[1]}px) scale(1.3)` }, { opacity: 0, transform: `translate(${blast[0]}px, ${blast[1]}px) scale(3)` }], { duration: 260, easing: 'ease-out' });
        if (gone) return;

        // 펑! 고리 두 겹이 번지고, 큰 별이 반짝 돌며, 여러 색 빛 알갱이가 바깥 겹과 안쪽 겹으로 두 번 튀었다 천천히 떨어집니다.
        const at = (x: number, y: number, extra = '') => `translate(${blast[0] + x}px, ${blast[1] + y}px)${extra}`;
        all('ring').forEach((r, i) =>
          void play(r, [{ opacity: 1, transform: at(0, 0, ' scale(.2)') }, { opacity: 0, transform: at(0, 0, ` scale(${2.6 + i * 1.1}) rotate(${40 + i * 30}deg)`) }], { duration: 620 + i * 180, delay: i * 90, easing: 'cubic-bezier(.15,.7,.3,1)' }),
        );
        void play(p('flare'), [{ opacity: 0, transform: at(0, 0, ' scale(.2) rotate(0deg)') }, { opacity: 1, transform: at(0, 0, ' scale(1.35) rotate(45deg)'), offset: 0.35 }, { opacity: 0, transform: at(0, 0, ' scale(.3) rotate(120deg)') }], { duration: 700, easing: 'ease-out' });
        const bits = all('bit');
        const reach = Math.min(86, room * 0.36);
        bits.forEach((b, i) => {
          const a = (i / bits.length) * Math.PI * 2 + (i % 2) * 0.2;
          const r = reach * (i % 2 ? 0.5 : 0.9) * (0.8 + ((i * 37) % 10) / 40);
          void play(
            b,
            trace(16, (t) => {
              const go = 1 - (1 - t) ** 3;
              return { opacity: Math.min(1, t * 10, (1 - t) * 2.2), transform: at(Math.cos(a) * r * go, Math.sin(a) * r * 0.8 * go + 34 * t * t, ` scale(${1.2 - t * 0.7})`) };
            }),
            { duration: 1300 + (i % 4) * 150, delay: (i % 2) * 120, easing: 'linear' },
          );
        });
        // 마법이 닿은 책등은 저마다의 빛을 두르고 둥실 떠올랐다가 제자리로 내려앉습니다.
        const glows = ['--pencil-sky', '--pencil-rose', '--pencil-ochre', '--pencil-lavender', '--pencil-sage'];
        books
          .map((b) => ({ b, d: Math.abs(local(b) - blast[0]) }))
          .filter(({ d }) => d < reach + 30)
          .forEach(({ b, d }, i) => {
            const c = `var(${glows[i % glows.length]})`;
            const up = 16 - Math.min(10, d / 10);
            const r = i % 2 ? 2.4 : -2.4;
            void play(
              b,
              [
                { transform: 'none', filter: 'none' },
                { transform: `translateY(${-up}px) rotate(${r}deg)`, filter: 'brightness(1.22)', offset: 0.3 },
                { transform: `translateY(${-up + 4}px) rotate(${-r / 2}deg)`, filter: 'brightness(1.12)', offset: 0.62 },
                { transform: 'translateY(2px)', filter: 'none', offset: 0.88 },
                { transform: 'none', filter: 'none' },
              ],
              { duration: 1700, delay: 80 + d * 2, easing: 'ease-in-out', fill: 'none' },
            );
          });
        await wait(520);
        if (gone) return;
        // 남은 불꽃이 여기저기서 톡톡 반짝입니다.
        sparks.slice(0, 9).forEach((sp, i) => {
          const a = i * 2.3;
          const x = blast[0] + Math.cos(a) * reach * 0.8;
          const y = blast[1] + Math.sin(a) * reach * 0.6 + 14;
          void play(sp, [{ opacity: 0, transform: `translate(${x}px, ${y}px) scale(.2)` }, { opacity: 1, transform: `translate(${x}px, ${y}px) scale(1.5) rotate(45deg)`, offset: 0.4 }, { opacity: 0, transform: `translate(${x}px, ${y + 6}px) scale(.2) rotate(90deg)` }], { duration: 520, delay: i * 70, easing: 'ease-out' });
        });
        await play(figure, [pose([hover[0] - 3, hover[1] + 2], lift), pose(hover, 4), pose(hover, 0)], { duration: 520, easing: 'ease-in-out' });
        await wait(700);
        if (gone) return;

        // 망토를 휘날리며 살짝 가라앉았다가 펼친 카드 쪽으로 쏜살같이 날아올라, 카드 뒤로 사라집니다.
        await fly(bez(hover, [hover[0] + 30, hover[1] + 34], [room * 0.7, hover[1] + 10], [room + MAGE_W * 1.6, -high + 10]), 900, easeIn, true);
        await wait(500);
        delete el.dataset.on;
      },
      async rubber({ left, right, books, atRight }: Side) {
        const el = gum.current!;
        const p = (name: string) => el.querySelector<HTMLElement>(`[data-p=${name}]`);
        const all = (name: string) => [...el.querySelectorAll<HTMLElement>(`[data-p=${name}]`)];
        // 마법사와 같이, 바깥 끝의 바닥이 (0, 0)이고 펼친 카드 쪽이 +x, 위가 -y 입니다.
        const room = right - left;
        const high = el.parentElement!.getBoundingClientRect().height;
        const outer = atRight ? right : left;
        const toward = atRight ? -1 : 1;
        el.style.left = outer + 'px';
        el.style.transform = `scaleX(${toward})`;
        const local = (b: HTMLElement) => (centre(b) - outer) * toward;
        void play(el, [{ opacity: 1 }, { opacity: 1 }], { duration: 1 });

        type Pt = [number, number];
        const [figure, hat, arm, fist, pow] = ['figure', 'hat', 'arm', 'fist', 'pow'].map(p);
        const [crouch, punch] = [p('crouch'), p('punch')];
        const steams = all('steam');
        const trace = (n: number, at: (t: number) => Keyframe) => Array.from({ length: n + 1 }, (_, k) => at(k / n));
        const mix = (a: number, b: number, t: number) => a + (b - a) * t;
        const go = (a: Pt, b: Pt, t: number): Pt => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
        const out = (t: number) => 1 - (1 - t) ** 3;
        const into = (t: number) => t * t * t;
        const smooth = (t: number) => t * t * (3 - 2 * t);
        const linear = (duration: number): KeyframeAnimationOptions => ({ duration, easing: 'linear' });
        const show = (which: Element | null, opacity: number, duration = 1) => void play(which, [{ opacity }, { opacity }], { duration });
        const stand = ([x, y]: Pt, deg = 0, sx = 1, sy = 1) => `translate(${x}px, ${y}px) rotate(${deg}deg) scale(${sx}, ${sy})`;
        /** 발이 at 에 있고 몸이 deg 만큼 기울었을 때 어깨의 자리 */
        const shoulder = ([x, y]: Pt, deg = 0): Pt => {
          const [dx, dy] = [((RUBBER_SHOULDER.x - RUBBER_FOOT.x) * GUM_W) / 200, ((RUBBER_SHOULDER.y - RUBBER_FOOT.y) * GUM_W) / 200];
          const r = (deg * Math.PI) / 180;
          return [x + dx * Math.cos(r) - dy * Math.sin(r), y + dx * Math.sin(r) + dy * Math.cos(r)];
        };
        /** 어깨에서 주먹까지 팔을 늘려 잇습니다. 길게 늘어날수록 고무줄처럼 가늘어집니다. */
        const reach = (from: (t: number) => Pt, to: (t: number) => Pt, duration: number, n = 24) => {
          const angle = (t: number) => {
            const [[ax, ay], [bx, by]] = [from(t), to(t)];
            return [Math.atan2(by - ay, bx - ax), Math.hypot(bx - ax, by - ay)];
          };
          void play(arm, trace(n, (t) => ({ opacity: 1, transform: `translate(${from(t)[0]}px, ${from(t)[1]}px) rotate(${angle(t)[0]}rad) scale(${angle(t)[1] / 100}, ${Math.max(0.6, 1.08 - angle(t)[1] / 420)})` })), linear(duration));
          return play(fist, trace(n, (t) => ({ opacity: 1, transform: `translate(${to(t)[0]}px, ${to(t)[1]}px) rotate(${angle(t)[0]}rad)` })), linear(duration));
        };
        /** 김 한 가닥. (x, y)에서 피어올라 휘청이며 옅어집니다. */
        const puff = (i: number, [x, y]: Pt, { dx = 0, up = 46, size = 1, delay = 0, duration = 1100 } = {}) => {
          const spin = i % 2 ? 1 : -1;
          void play(
            steams[i % steams.length],
            trace(12, (t) => ({ opacity: Math.min(1, t * 7, (1 - t) * 2) * 0.92, transform: `translate(${x + dx * out(t) + Math.sin(t * 5 + i) * 4}px, ${y - up * out(t)}px) rotate(${spin * mix(-14, 26, t)}deg) scale(${size * mix(0.35, 1.25, out(t))})` })),
            { duration, delay, easing: 'linear' },
          );
        };
        const nudge = (b: Element, x: number, deg: number, duration = 420, delay = 0) =>
          void play(b, [{ transform: 'none' }, { transform: `translateX(${x}px) rotate(${deg}deg)`, offset: 0.25 }, { transform: `translateX(${-x * 0.4}px) rotate(${-deg * 0.4}deg)`, offset: 0.6 }, { transform: 'none' }], { duration, delay, easing: 'ease-out', fill: 'none' });

        // 바깥에서 팔만 쭉 늘어나 책 윗단을 붙잡습니다.
        const spot: Pt = [Math.max(GUM_W * 0.62, Math.min(room - GUM_W * 0.75, room * 0.4)), 0];
        const grabbed = books.reduce((a, b) => (Math.abs(local(b) - room * 0.62) < Math.abs(local(a) - room * 0.62) ? b : a));
        const grip: Pt = [local(grabbed), -(high - YARD) + 6];
        const away: Pt = [-GUM_W * 0.8, -high * 0.3];
        const lean = 34;
        await reach(() => shoulder(away, lean), (t) => go([-20, -high * 0.45], grip, out(t)), 300);
        nudge(grabbed, 3 * toward, 2 * toward);
        await reach(() => shoulder(away, lean), (t) => [grip[0] + Math.sin(t * 22) * 1.4 * (1 - t), grip[1]], 170, 12);
        if (gone) return;
        // 늘어난 팔이 줄어드는 힘으로 몸이 날아와, 손을 놓고 책 앞에 내려섭니다.
        show(crouch, 0);
        show(punch, 1);
        const near: Pt = [grip[0] - 34, grip[1] + 74];
        const flight = (t: number) => go(away, near, into(t) * 0.4 + t * 0.6);
        const fling = trace(16, (t) => ({ opacity: 1, transform: stand(flight(t), lean, 1 + 0.12 * Math.sin(t * Math.PI), 1) }));
        void play(figure, fling, linear(330));
        void play(hat, fling, linear(330));
        await reach((t) => shoulder(flight(t), lean), () => grip, 330);
        show(arm, 0);
        show(fist, 0);
        const fall = trace(16, (t) => ({ opacity: 1, transform: stand([mix(near[0], spot[0], t), near[1] * (1 - t * t) - Math.sin(t * Math.PI) * 14], mix(lean, 0, out(t))) }));
        void play(hat, fall, linear(360));
        await play(figure, fall, linear(360));
        if (gone) return;

        // 쿵. 한 주먹으로 바닥을 짚고 웅크립니다.
        show(punch, 0);
        show(hat, 0);
        show(crouch, 1);
        [0, 1, 2, 3].forEach((i) => puff(i, [spot[0] + (i % 2 ? 25 : -25), -5], { dx: (i % 2 ? 1 : -1) * (12 + i * 5), up: 8 + i * 2, size: 0.7, duration: 620 }));
        books.forEach((b) => nudge(b, 0, (local(b) > spot[0] ? 1 : -1) * 1.2 * toward, 380));
        await play(figure, [stand(spot, 0, 1.16, 0.78), stand(spot, 0, 0.95, 1.07), stand(spot)].map((transform) => ({ opacity: 1, transform })), { duration: 340, easing: 'ease-out' });
        // 힘을 끌어올립니다. 심장이 뛰듯 몸이 울리고, 살갗이 달아오르고, 온몸에서 김이 피어오릅니다.
        all('heat').forEach((h) => void play(h, [{ opacity: 0 }, { opacity: 0.85 }], { duration: 620, delay: 150, easing: 'ease-in' }));
        void play(p('shine'), [0, 0.9, 0.45, 0.95, 0.6].map((opacity) => ({ opacity })), { duration: 1400, delay: 200 });
        const vents: Pt[] = [[-30, -40], [28, -62], [-6, -84], [40, -34], [-38, -10], [12, -88], [-20, -66], [36, -8], [2, -70], [-34, -52], [30, -76], [-12, -90], [40, -48], [-28, -24]];
        vents.forEach(([x, y], i) => puff(i + 4, [spot[0] + x * 0.8, y * 0.8], { dx: x * 0.3, up: 30 + ((i * 17) % 34), size: 0.8 + ((i * 7) % 5) / 10, delay: 80 + i * 72 }));
        await play(figure, [[1, 1], [1.05, 0.95], [0.98, 1.03], [1.06, 0.94], [0.98, 1.03], [1.07, 0.92], [1, 1]].map(([sx, sy]) => ({ opacity: 1, transform: stand(spot, 0, sx, sy) })), { duration: 1200, easing: 'ease-in-out' });
        if (gone) return;

        // 고무고무. 팔을 뒤로 길게 늘렸다가 펼친 카드의 옆면까지 한 번에 뻗습니다.
        show(crouch, 0);
        show(punch, 1);
        show(hat, 1);
        const wind: Pt = [4, -64];
        const target: Pt = [room - 5, -52];
        const both = (frames: Keyframe[], options: KeyframeAnimationOptions) => (void play(hat, frames, options), play(figure, frames, options));
        const pull = (t: number) => -13 * out(t);
        void both(trace(12, (t) => ({ opacity: 1, transform: stand(spot, pull(t)) })), linear(360));
        await reach((t) => shoulder(spot, pull(t)), (t) => go([spot[0] + 22, -40], wind, out(t)), 360);
        await reach(() => shoulder(spot, -13), (t) => [wind[0] + Math.sin(t * 30) * 1.2, wind[1]], 110, 10);
        if (gone) return;
        const thrust = (t: number) => mix(-13, 9, t);
        void both(trace(8, (t) => ({ opacity: 1, transform: stand([spot[0] + 5 * t, 0], thrust(t)) })), linear(120));
        await reach((t) => shoulder([spot[0] + 5 * t, 0], thrust(t)), (t) => go(wind, target, t * t), 120, 12);
        const open = row.current?.querySelector('[data-slot][data-active]');
        if (open) nudge(open, 5 * toward, 0.25 * toward, 460);
        books.filter((b) => local(b) > spot[0]).forEach((b, i) => nudge(b, 3 * toward, 2.6 * toward, 520, i * 40));
        void play(pow, [{ opacity: 1, transform: `translate(${target[0] - 8}px, ${target[1]}px) scale(.4)` }, { opacity: 1, transform: `translate(${target[0] - 8}px, ${target[1]}px) scale(1.25)`, offset: 0.4 }, { opacity: 0, transform: `translate(${target[0] - 8}px, ${target[1]}px) scale(1.45)` }], { duration: 420, easing: 'ease-out' });
        [0, 1, 2].forEach((i) => puff(i, [mix(spot[0] + 20, target[0], (i + 1) / 4), -50], { dx: -10, up: 16, size: 0.6, duration: 700 }));
        const lunge: Pt = [spot[0] + 5, 0];
        await reach(() => shoulder(lunge, 9), (t) => [target[0] + Math.sin(t * 20) * 1.5 * (1 - t), target[1]], 170, 10);
        const held: Pt = [lunge[0] + 23, -38];
        await reach(() => shoulder(lunge, 9), (t) => go(target, held, out(t) + Math.sin(t * Math.PI) * 0.12), 240);
        await wait(140);
        if (gone) return;

        // 순식간에 사라지고, 그 자리에는 김과 밀짚모자만 남습니다.
        [arm, fist].forEach((x) => show(x, 0));
        void play(figure, [{ opacity: 1, transform: stand(lunge, 9) }, { opacity: 0, transform: stand([lunge[0] - 26, 0], 4, 1.5, 0.9) }], { duration: 110, easing: 'ease-in' });
        for (let i = 4; i < 14; i++) puff(i, [lunge[0] + ((i * 29) % 56) - 28, -8 - ((i * 23) % 62)], { dx: ((i * 13) % 24) - 14, up: 20, size: 1, duration: 800 });
        await play(hat, [0, -5, 1, -3].map((y, i) => ({ opacity: 1, transform: stand([lunge[0], y], [9, 3, -4, 0][i]) })), { duration: 620, easing: 'ease-in-out' });
        if (gone) return;
        // 아차. 바깥에서 팔이 늘어나 모자를 채 갑니다.
        const brim: Pt = [lunge[0] - 5, -3 - ((RUBBER_FOOT.y - 40) * GUM_W) / 200];
        const door: Pt = [-24, -58];
        await reach(() => door, (t) => go([-10, -58], brim, out(t)), 260);
        await reach(() => door, () => brim, 120, 4);
        const slip = (t: number) => into(t);
        void play(hat, trace(16, (t) => ({ opacity: 1, transform: stand([mix(lunge[0], lunge[0] - brim[0] - 70, slip(t)), -3], -16 * out(t)) })), linear(360));
        await reach(() => door, (t) => go(brim, [-70, brim[1]], slip(t)), 360);
      },
    };

    (async () => {
      // 처음에는 들어오자마자 나와 살아 있는 책꽂이라는 걸 알립니다. 그다음부터는 책이 다 넘어간 뒤에 나오고, 가끔 건너뜁니다.
      await wait(visits.current ? AFTER_TURN : FIRST);
      while (!gone) {
        const where = side();
        if (where && !document.hidden && (visits.current === 0 || Math.random() < 0.7)) {
          const first = visits.current++ === 0;
          const names = (['swing', 'hop', 'hang', 'wizard', 'rubber'] as const).filter((n) => !only || n === only).filter((n) => (only || n !== last.current) && (n === 'hang' || n === 'wizard' || n === 'rubber' || where.books.length > 1) && ((n !== 'wizard' && n !== 'rubber') || where.right - where.left > MAGE_W * 2));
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
      const guests = [swing.current, hang.current, cat.current, mage.current, gum.current];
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
        <div ref={mage} className={s.mage} style={{ width: MAGE_W }}>
          <Wizard />
        </div>
        <div ref={gum} className={s.mage} style={{ width: GUM_W }}>
          <Rubber />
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
