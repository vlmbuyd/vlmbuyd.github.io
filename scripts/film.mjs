/**
 * 움직이는 화면을 한 장씩 찍습니다. 페이지의 시계를 멈춰 두고 정한 만큼만 흘려보낸 뒤 찍으므로, 컴퓨터가 느려도 빠지거나 끊기는 장면이 없습니다.
 * 스크립트의 시계(requestAnimationFrame, setTimeout, performance.now, Date)와 CSS 의 움직임을 함께 흘립니다.
 */

import sharp from 'sharp';

/** 페이지를 열기 전에 부릅니다. Math.random 도 seed 로 고정해, 같은 seed 면 늘 같은 장면이 나옵니다. */
export const freeze = (page, seed) =>
  page.addInitScript((n) => {
    const frame = window.requestAnimationFrame.bind(window);
    const drawn = () => new Promise((done) => frame(() => frame(done)));
    let a = n;
    Math.random = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    let now = 0;
    let id = 1;
    const RealDate = Date;
    const born = RealDate.now();
    performance.now = () => now;
    window.Date = class extends RealDate {
      constructor(...given) {
        super(...(given.length ? given : [born + now]));
      }
      static now = () => born + now;
    };
    const timers = new Map();
    let frames = new Map();
    const wait = (every) => (run, ms = 0, ...args) => {
      const gap = Math.max(Number(ms) || 0, every ? 4 : 0);
      timers.set(++id, { run, args, at: now + gap, every: every && gap });
      return id;
    };
    window.setTimeout = wait(false);
    window.setInterval = wait(true);
    window.clearTimeout = window.clearInterval = (n) => void timers.delete(n);
    window.requestAnimationFrame = (run) => {
      frames.set(++id, run);
      return id;
    };
    window.cancelAnimationFrame = (n) => void frames.delete(n);
    const safely = (run, ...args) => {
      try {
        run(...args);
      } catch (e) {
        console.error(e);
      }
    };
    const tick = (ms) => {
      const to = now + ms;
      for (let turn = 0; turn < 500; turn++) {
        const [n, due] = [...timers].filter(([, t]) => t.at <= to).sort(([, p], [, q]) => p.at - q.at)[0] ?? [];
        if (!due) break;
        now = Math.max(now, due.at);
        if (due.every) due.at = now + due.every;
        else timers.delete(n);
        if (typeof due.run === 'function') safely(due.run, ...due.args);
      }
      now = to;
      const list = frames;
      frames = new Map();
      for (const run of list.values()) safely(run, now);
    };

    const held = new WeakMap();
    const push = (ms) => {
      for (const m of document.getAnimations()) {
        const at = held.get(m);
        if (at === undefined || m.playState === 'finished') continue;
        if (at + ms >= m.effect.getComputedTiming().endTime) m.finish();
        else {
          held.set(m, at + ms);
          m.currentTime = at + ms;
        }
      }
    };
    /** 새로 시작한 움직임은 첫 순간에 붙잡아 둡니다. */
    const hold = () => {
      for (const m of document.getAnimations()) {
        if (held.has(m) || m.playState === 'finished') continue;
        m.pause();
        m.currentTime = 0;
        held.set(m, 0);
      }
    };
    /** 화면은 step 마다 한 번씩 그립니다. 그림들이 느린 기기로 여겨 해상도를 낮추지 않게 25ms 를 넘기지 않습니다. */
    window.__film = async (ms, step = 25) => {
      for (let left = ms; left > 0; left -= step) tick(Math.min(left, step));
      push(ms);
      await drawn(); // 화면에 들어온 것을 알아챌 틈
      hold();
      await drawn();
    };
  }, seed);

/** 시계를 ms 만큼 흘려보냅니다. */
export const flow = (page, ms) => page.evaluate((t) => window.__film(t), ms);
/** 처음 그림과 글꼴을 다 받을 때까지, 시계는 조금만 흘리며 기다립니다. */
export async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  for (let i = 0; i < 24; i++) {
    await flow(page, 25);
    await page.waitForTimeout(60);
  }
}
/** 찍지 않고 건너뜁니다. 오래 멈췄다 깨어난 것처럼 크게 넘겨, 그림은 한 번에 0.08초씩 나아갑니다. */
export async function skip(page, seconds) {
  for (let left = Math.round(seconds / 0.08); left > 0; left -= 10)
    await page.evaluate((n) => window.__film(n * 200, 200), Math.min(10, left));
}

/**
 * 찍은 장({ png, ms })을 움직이는 webp 하나로 잇습니다. 한 번에 압축하면 어두운 색의 작은 차이가 버려지고 쌓여 앞 장면의 얼룩이 남습니다.
 * 그래서 끊을 자리(fresh)와 every 장마다 나눠 압축해, 구간의 첫 장은 화면 전체를 새로 그리게 하고 조각(ANMF)만 차례로 이어 붙입니다.
 */
export async function stitch(film, { width, quality, every = 60 }) {
  const runs = [];
  for (const s of film) {
    if (!runs.length || s.fresh || runs.at(-1).length >= every) runs.push([]);
    runs.at(-1).push(s);
  }
  const files = [];
  for (const run of runs) {
    // 한 장뿐이면 움직이는 그림이 되지 않으므로 둘로 나눠 담습니다.
    const list = run.length > 1 ? run : [0, 1].map(() => ({ ...run[0], ms: run[0].ms / 2 }));
    const small = await Promise.all(list.map((s) => sharp(s.png).removeAlpha().resize({ width }).png({ compressionLevel: 1 }).toBuffer()));
    files.push(await sharp(small, { join: { animated: true }, limitInputPixels: false }).webp({ quality, effort: 4, loop: 0, delay: list.map((s) => Math.round(s.ms)), minSize: true }).toBuffer());
  }
  const chunks = (file) => {
    const list = [];
    for (let at = 12; at + 8 <= file.length; ) {
      const size = 8 + file.readUInt32LE(at + 4);
      list.push({ name: file.toString('latin1', at, at + 4), data: file.subarray(at, at + size + (size % 2)) });
      at += size + (size % 2);
    }
    return list;
  };
  const all = files.map(chunks);
  const head = Buffer.from(all[0].find((c) => c.name === 'VP8X').data);
  for (const list of all) head[8] |= list.find((c) => c.name === 'VP8X').data[8];
  const body = Buffer.concat([Buffer.from('WEBP'), head, all[0].find((c) => c.name === 'ANIM').data, ...all.flat().filter((c) => c.name === 'ANMF').map((c) => c.data)]);
  const riff = Buffer.alloc(8);
  riff.write('RIFF');
  riff.writeUInt32LE(body.length, 4);
  return Buffer.concat([riff, body]);
}
