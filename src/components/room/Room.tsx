'use client';
/**
 * 첫 화면의 작업실. 소개 표지와 같은 먹그림입니다. 아래부터 벽색, 먹으로 그린 방(scripts/ink/desk.py), 움직이는 사람과 책상(desk.ts)입니다.
 * - 상황이 바뀌면 벽색이 바뀝니다. 스탠드를 누르면 빛깔을 직접 고를 수도 있습니다.
 * - 마우스를 옮기면 고양이와 내가 눈으로 좇습니다. 사람을 누르면 돌아앉아 손을 흔들고, 고양이를 누르면 자판까지 내려오고, 옆 모니터를 누르면 공룡이 뜁니다.
 * 처음에는 멈춘 그림이 보이고, 첫 장이 그려지면 같은 자리에서 이어 움직입니다. 움직임 줄이기 설정이면 멈춘 그림으로 둡니다.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import ink from '@/app/about/puppet/atlas.json';
import { play } from '@/app/about/puppet/run';
import { DUSK, Springs, clamp, type Kit } from '@/app/about/puppet/painter';
import { sheetUrl } from '@/app/about/puppet/sheets';
import { track } from '@/scripts/analytics';
import props from './atlas.json';
import { Desk, type Act, type Mood } from './desk';
import s from './room.module.css';

const KIT: Kit = { atlas: { ...ink, ...props } as unknown as Kit['atlas'], sheets: [sheetUrl('people'), '/home/ink-desk.webp'] };
/** 움직이는 것이 놓이는 자리. 방 그림(2400 x 1350) 좌표이고 room.module.css 의 .live 와 같습니다. */
const AREA = { x: 640, y: 30, w: 1760 };
/** 인형의 (0, 0)이 놓이는 자리와 한 칸의 크기. scripts/ink/desk.py 와 같은 값입니다. */
const [OX, OY, UNIT] = [1150, 1200, 4.2];
const LAMPS: (Mood | null)[] = [null, 'win', 'bug', 'music'];

export default function Room({ children }: { children?: ReactNode }) {
  const world = useRef<HTMLDivElement>(null);
  const actors = useRef<HTMLCanvasElement>(null);
  const desk = useRef<Desk | null>(null);
  const [live, setLive] = useState(false);
  const [mood, setMood] = useState<Mood>('calm');
  const [lamp, setLamp] = useState(0);

  useEffect(() => {
    const [box, gl] = [world.current, actors.current];
    if (!box || !gl || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const show = (desk.current = new Desk({ mood: setMood }));
    // 개발할 때 /?act=sip 처럼 열면 그 몸짓부터 봅니다.
    const act = process.env.NODE_ENV === 'development' && new URLSearchParams(location.search).get('act');
    if (act) show.cue(act as Act);
    const view = new Springs({ x: 0, y: 0 });
    const { stop } = play({
      canvas: gl,
      kit: KIT,
      ring: 1.5,
      paper: DUSK,
      frame: () => {
        const k = gl.clientWidth / AREA.w;
        return { x: (OX - AREA.x) * k, y: (OY - AREA.y) * k, k: UNIT * k };
      },
      show: () => ({
        step(dt) {
          show.step(dt);
          view.step(dt);
        },
        draw(p) {
          box.style.transform = `translate3d(${view.v.x.toFixed(2)}px, ${(view.v.y + scrollY * 0.12).toFixed(2)}px, 0)`;
          show.draw(p);
        },
      }),
      ready: () => setLive(true),
      lost: () => setLive(false),
    });
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = box.getBoundingClientRect();
      if (r.bottom < 0) return;
      const k = 2400 / r.width;
      show.watch(((e.clientX - r.left) * k - OX) / UNIT, ((e.clientY - r.top) * k - OY) / UNIT);
      view.to({ x: -(e.clientX / innerWidth - 0.5) * 12, y: -(clamp(e.clientY / innerHeight) - 0.5) * 7 }, 1.1);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      stop();
      window.removeEventListener('pointermove', move);
    };
  }, []);

  const touch = (what: string, run: () => void) => () => {
    run();
    track('room_touch', { what });
  };
  return (
    <div className={s.room} data-live={live || undefined} data-mood={(mood === 'calm' && LAMPS[lamp]) || mood}>
      <div ref={world} className={s.world}>
        <span className={s.light} aria-hidden="true" />
        <img src="/home/room.webp" data-img="done" width={2400} height={1350} alt="" fetchPriority="high" />
        {children}
        {!live && <img src="/home/room-still.webp" data-img="done" width={1760} height={1260} className={s.live} fetchPriority="high" alt="책과 쪽지가 가득한 방에서 노란 목도리를 두른 사람이 모니터 세 대 앞에 앉아 코딩하고, 모니터 위에서는 검은 고양이가 쉬고 있는 먹그림" />}
        <canvas ref={actors} className={s.live} aria-hidden="true" />
        <button type="button" className={s.me} aria-label="인사 건네기" onClick={touch('me', () => desk.current?.cue('hello'))} />
        <button type="button" className={s.cat} aria-label="고양이 부르기" onClick={touch('cat', () => desk.current?.cue('cat'))} />
        <button type="button" className={s.game} aria-label="화면 속 공룡 뛰게 하기" onClick={touch('dino', () => desk.current?.screens.jump())} />
        <button type="button" className={s.lamp} aria-label="방 조명 바꾸기" onClick={touch('lamp', () => setLamp((m) => (m + 1) % LAMPS.length))} />
      </div>
    </div>
  );
}
