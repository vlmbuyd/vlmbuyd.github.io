/**
 * 고무 인간의 한 바탕. 팔이 먼저 늘어나 grip 을 붙잡고 튕겨 들어와, 바닥을 짚고 달아오른 뒤 target 을 한 방 때리고 사라집니다.
 * 전체 글의 책꽂이(ShelfPlay)와 서재 감상평(RubberVisit)이 함께 씁니다. 여기서 고치면 두 곳이 같이 바뀝니다.
 * 좌표는 바깥 끝의 바닥이 (0, 0), 안쪽이 +x, 위가 -y 입니다.
 */
import { RUBBER_FOOT, RUBBER_SHOULDER } from './Rubber';

type Pt = [number, number];
/** 맞거나 밟힌 것이 흔들리는 몸짓 */
export type Nudge = (b: Element, x: number, deg: number, duration?: number, delay?: number) => void;
type Stage = {
  el: HTMLElement;
  /** 그림 너비와 무대 높이(px) */
  width: number;
  high: number;
  /** 내려설 자리, 붙잡을 곳, 때릴 곳 */
  spot: number;
  grip: Pt;
  target: Pt;
  play: (el: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions) => Promise<void>;
  wait: (ms: number) => Promise<void>;
  gone: () => boolean;
  onGrab?: (nudge: Nudge) => void;
  onLand?: (nudge: Nudge) => void;
  onHit?: (nudge: Nudge) => void;
};

export async function playRubber(stage: Stage) {
  const { el, width, high, grip, target, play, wait, gone } = stage;
  const p = (name: string) => el.querySelector<HTMLElement>(`[data-p=${name}]`);
  const all = (name: string) => [...el.querySelectorAll<HTMLElement>(`[data-p=${name}]`)];
  void play(el, [{ opacity: 1 }, { opacity: 1 }], { duration: 1 });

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
    const [dx, dy] = [((RUBBER_SHOULDER.x - RUBBER_FOOT.x) * width) / 200, ((RUBBER_SHOULDER.y - RUBBER_FOOT.y) * width) / 200];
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
  const nudge: Nudge = (b, x, deg, duration = 420, delay = 0) =>
    void play(b, [{ transform: 'none' }, { transform: `translateX(${x}px) rotate(${deg}deg)`, offset: 0.25 }, { transform: `translateX(${-x * 0.4}px) rotate(${-deg * 0.4}deg)`, offset: 0.6 }, { transform: 'none' }], { duration, delay, easing: 'ease-out', fill: 'none' });

  // 바깥에서 팔만 쭉 늘어나 책 윗단을 붙잡습니다.
  const spot: Pt = [stage.spot, 0];
  const away: Pt = [-width * 0.8, -high * 0.3];
  const lean = 34;
  await reach(() => shoulder(away, lean), (t) => go([-20, -high * 0.45], grip, out(t)), 300);
  stage.onGrab?.(nudge);
  await reach(() => shoulder(away, lean), (t) => [grip[0] + Math.sin(t * 22) * 1.4 * (1 - t), grip[1]], 170, 12);
  if (gone()) return;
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
  if (gone()) return;

  // 쿵. 한 주먹으로 바닥을 짚고 웅크립니다.
  show(punch, 0);
  show(hat, 0);
  show(crouch, 1);
  [0, 1, 2, 3].forEach((i) => puff(i, [spot[0] + (i % 2 ? 25 : -25), -5], { dx: (i % 2 ? 1 : -1) * (12 + i * 5), up: 8 + i * 2, size: 0.7, duration: 620 }));
  stage.onLand?.(nudge);
  await play(figure, [stand(spot, 0, 1.16, 0.78), stand(spot, 0, 0.95, 1.07), stand(spot)].map((transform) => ({ opacity: 1, transform })), { duration: 340, easing: 'ease-out' });
  // 힘을 끌어올립니다. 심장이 뛰듯 몸이 울리고, 살갗이 달아오르고, 온몸에서 김이 피어오릅니다.
  all('heat').forEach((h) => void play(h, [{ opacity: 0 }, { opacity: 0.85 }], { duration: 620, delay: 150, easing: 'ease-in' }));
  void play(p('shine'), [0, 0.9, 0.45, 0.95, 0.6].map((opacity) => ({ opacity })), { duration: 1400, delay: 200 });
  const vents: Pt[] = [[-30, -40], [28, -62], [-6, -84], [40, -34], [-38, -10], [12, -88], [-20, -66], [36, -8], [2, -70], [-34, -52], [30, -76], [-12, -90], [40, -48], [-28, -24]];
  vents.forEach(([x, y], i) => puff(i + 4, [spot[0] + x * 0.8, y * 0.8], { dx: x * 0.3, up: 30 + ((i * 17) % 34), size: 0.8 + ((i * 7) % 5) / 10, delay: 80 + i * 72 }));
  await play(figure, [[1, 1], [1.05, 0.95], [0.98, 1.03], [1.06, 0.94], [0.98, 1.03], [1.07, 0.92], [1, 1]].map(([sx, sy]) => ({ opacity: 1, transform: stand(spot, 0, sx, sy) })), { duration: 1200, easing: 'ease-in-out' });
  if (gone()) return;

  // 고무고무. 팔을 뒤로 길게 늘렸다가 펼친 카드의 옆면까지 한 번에 뻗습니다.
  show(crouch, 0);
  show(punch, 1);
  show(hat, 1);
  const wind: Pt = [4, -64];
  const both = (frames: Keyframe[], options: KeyframeAnimationOptions) => (void play(hat, frames, options), play(figure, frames, options));
  const pull = (t: number) => -13 * out(t);
  void both(trace(12, (t) => ({ opacity: 1, transform: stand(spot, pull(t)) })), linear(360));
  await reach((t) => shoulder(spot, pull(t)), (t) => go([spot[0] + 22, -40], wind, out(t)), 360);
  await reach(() => shoulder(spot, -13), (t) => [wind[0] + Math.sin(t * 30) * 1.2, wind[1]], 110, 10);
  if (gone()) return;
  const thrust = (t: number) => mix(-13, 9, t);
  void both(trace(8, (t) => ({ opacity: 1, transform: stand([spot[0] + 5 * t, 0], thrust(t)) })), linear(120));
  await reach((t) => shoulder([spot[0] + 5 * t, 0], thrust(t)), (t) => go(wind, target, t * t), 120, 12);
  stage.onHit?.(nudge);
  void play(pow, [{ opacity: 1, transform: `translate(${target[0] - 8}px, ${target[1]}px) scale(.4)` }, { opacity: 1, transform: `translate(${target[0] - 8}px, ${target[1]}px) scale(1.25)`, offset: 0.4 }, { opacity: 0, transform: `translate(${target[0] - 8}px, ${target[1]}px) scale(1.45)` }], { duration: 420, easing: 'ease-out' });
  [0, 1, 2].forEach((i) => puff(i, [mix(spot[0] + 20, target[0], (i + 1) / 4), -50], { dx: -10, up: 16, size: 0.6, duration: 700 }));
  const lunge: Pt = [spot[0] + 5, 0];
  await reach(() => shoulder(lunge, 9), (t) => [target[0] + Math.sin(t * 20) * 1.5 * (1 - t), target[1]], 170, 10);
  const held: Pt = [lunge[0] + 23, -38];
  await reach(() => shoulder(lunge, 9), (t) => go(target, held, out(t) + Math.sin(t * Math.PI) * 0.12), 240);
  await wait(140);
  if (gone()) return;

  // 순식간에 사라지고, 그 자리에는 김과 밀짚모자만 남습니다.
  [arm, fist].forEach((x) => show(x, 0));
  void play(figure, [{ opacity: 1, transform: stand(lunge, 9) }, { opacity: 0, transform: stand([lunge[0] - 26, 0], 4, 1.5, 0.9) }], { duration: 110, easing: 'ease-in' });
  for (let i = 4; i < 14; i++) puff(i, [lunge[0] + ((i * 29) % 56) - 28, -8 - ((i * 23) % 62)], { dx: ((i * 13) % 24) - 14, up: 20, size: 1, duration: 800 });
  await play(hat, [0, -5, 1, -3].map((y, i) => ({ opacity: 1, transform: stand([lunge[0], y], [9, 3, -4, 0][i]) })), { duration: 620, easing: 'ease-in-out' });
  if (gone()) return;
  // 아차. 바깥에서 팔이 늘어나 모자를 채 갑니다.
  const brim: Pt = [lunge[0] - 5, -3 - ((RUBBER_FOOT.y - 40) * width) / 200];
  const door: Pt = [-24, -58];
  await reach(() => door, (t) => go([-10, -58], brim, out(t)), 260);
  await reach(() => door, () => brim, 120, 4);
  const slip = (t: number) => into(t);
  void play(hat, trace(16, (t) => ({ opacity: 1, transform: stand([mix(lunge[0], lunge[0] - brim[0] - 70, slip(t)), -3], -16 * out(t)) })), linear(360));
  await reach(() => door, (t) => go(brim, [-70, brim[1]], slip(t)), 360);
}
