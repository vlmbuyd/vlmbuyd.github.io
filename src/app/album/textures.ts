/**
 * 사진을 필요한 만큼만 받아 그림판에 올리는 곳.
 * 모든 사진은 밀착 인화지(mini)로 바로 보이고, 화면에 크게 놓인 사진만 더 큰 그림을 받습니다.
 * 움직이는 중에 한꺼번에 올리면 화면이 끊기므로 한 장면에 한 장씩만 올리고, 오래 보지 않은 것은 치웁니다.
 */
import type { Brush, Cell, Texture } from './gl';
import { MINI, type AlbumPhoto } from './types';

const KEEP = 72;
const AT_ONCE = 4;

export const bitmap = async (src: string, options?: ImageBitmapOptions) => {
  const res = await fetch(encodeURI(src));
  if (!res.ok) throw new Error(`${src}: ${res.status}`);
  return createImageBitmap(await res.blob(), options);
};

export function createTextures(brush: Brush, photos: readonly AlbumPhoto[], wake: () => void, onLoad: (done: number) => void) {
  const big: (Texture | undefined)[] = photos.map(() => undefined);
  const cells: (Cell | undefined)[] = photos.map(() => undefined);
  const used = photos.map(() => 0);
  const sharp = new Set<number>();
  const asked = new Set<number>();
  const failed = new Set<number>();
  let wants: { i: number; near: number }[] = [];
  const arrived: { i: number; image: ImageBitmap; full: boolean }[] = [];
  let alive = true;
  let flying = 0;

  const sheets = [...new Set(photos.map((p) => p.mini[0]))];
  let done = 0;
  for (const k of sheets) {
    bitmap(`/album/mini-${k}.webp`).then((image) => {
      if (!alive) return;
      const tex = brush.texture(image, undefined, false);
      image.close();
      photos.forEach((p, i) => { if (p.mini[0] === k) cells[i] = { tex, at: p.mini.slice(1).map((v) => v / MINI), ready: 0 }; });
    }).catch(() => {}).finally(() => { if (alive) { onLoad(++done / sheets.length); wake(); } });
  }

  const fetchOne = (i: number, full: boolean) => {
    flying += 1;
    asked.add(i);
    bitmap(full ? photos[i].src : photos[i].thumb)
      .then((image) => { if (alive) arrived.push({ i, image, full }); else image.close(); })
      .catch(() => { failed.add(i); if (full) sharp.delete(i); })
      .finally(() => { flying -= 1; asked.delete(i); if (alive) wake(); });
  };

  return {
    big,
    cells,
    /** 이번 장면에 크게 보이는 사진. near 가 작을수록 먼저 받습니다. */
    want(i: number, near: number, now: number) {
      used[i] = now;
      if (!big[i] && !asked.has(i) && !failed.has(i)) wants.push({ i, near });
    },
    /** 꺼내 보는 사진은 원본으로 바꿉니다. */
    sharpen(i: number) {
      if (sharp.has(i)) return;
      sharp.add(i);
      fetchOne(i, true);
    },
    /** 한 장면에 한 번. 올릴 것이 남아 있으면 true 를 돌려줍니다. calm 이 아니면 원본처럼 큰 것은 멈춘 뒤에 올립니다. */
    pump(now: number, dt: number, still: boolean, calm: boolean) {
      let busy = false;
      const at = arrived.findIndex((a) => calm || !a.full);
      if (at >= 0) {
        const [{ i, image, full }] = arrived.splice(at, 1);
        if (full || !big[i]) big[i] = { tex: brush.texture(image, big[i]?.tex), ratio: image.width / image.height, ready: big[i]?.ready ?? 0 };
        image.close();
        busy = true;
      }
      if (arrived.length) busy = true;
      if (wants.length) {
        wants.sort((a, b) => a.near - b.near);
        for (const { i } of wants) { if (flying >= AT_ONCE) break; if (!asked.has(i)) fetchOne(i, false); }
        wants = [];
      }
      for (const list of [big, cells]) for (const t of list) if (t && t.ready < 1) { t.ready = still ? 1 : Math.min(1, t.ready + dt / 0.3); busy = true; }
      const held = big.flatMap((t, i) => (t ? [i] : []));
      if (held.length > KEEP) {
        const old = held.reduce((a, b) => (used[a] < used[b] ? a : b));
        // 지금 보고 있는 사진은 치우지 않습니다.
        if (used[old] < now - 1500) {
          brush.drop(big[old]!.tex);
          big[old] = undefined;
          sharp.delete(old);
        }
      }
      return busy;
    },
    destroy() { alive = false; for (const a of arrived) a.image.close(); },
  };
}
