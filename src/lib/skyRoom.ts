/**
 * 하늘 손님(이스터에그 그림)이 설 빈자리를 재는 도구.
 *
 * 손님은 화면에 고정되어 떠 있고 글은 그 아래로 스크롤됩니다. 그래서 지금 보이는 화면만이 아니라 위아래로 조금 더 넓게 훑어,
 * 글자, 그림, 칠하거나 테두리를 두른 상자가 하나도 지나가지 않는 세로 띠(strip)를 찾습니다. 화면 폭이나 본문 칸 너비를
 * 가정하지 않고 그 페이지에 실제로 놓인 것을 재므로, 해상도와 페이지 모양이 달라도 같은 규칙으로 빈자리를 찾습니다.
 * 화면에 붙어 있는 틀(머리글, 목차, 메모 단추처럼 position: fixed 인 것)은 따로 모아 손님이 피하게 합니다.
 */

export type Box = { left: number; top: number; right: number; bottom: number };

const MEDIA = new Set(['IMG', 'SVG', 'VIDEO', 'CANVAS', 'IFRAME', 'PICTURE', 'HR', 'INPUT', 'TEXTAREA', 'SELECT', 'BUTTON']);

/** 계산된 색의 불투명도. rgba(), color(... / a), oklab(... / a) 모두 읽습니다. */
function alpha(c: string) {
  if (!c || c === 'transparent') return 0;
  const m = c.match(/\/\s*([\d.]+)(%?)\s*\)$/) ?? c.match(/^rgba\(.*,\s*([\d.]+)(%?)\)$/);
  if (!m) return 1;
  return m[2] ? parseFloat(m[1]) / 100 : parseFloat(m[1]);
}

/** 아래 테두리가 눈에 보이는지 */
const underline = (cs: CSSStyleDeclaration) =>
  parseFloat(cs.borderBottomWidth) > 0 && cs.borderBottomStyle !== 'none' && alpha(cs.borderBottomColor) > 0.04;
const segment = (r: DOMRect, inset: number): Box => ({ left: r.left + inset, right: r.right - inset, top: r.bottom, bottom: r.bottom });

function paints(cs: CSSStyleDeclaration) {
  if (alpha(cs.backgroundColor) > 0.04 || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none') return true;
  return (['Top', 'Right', 'Bottom', 'Left'] as const).some(
    (k) => parseFloat(cs[`border${k}Width`]) > 0 && cs[`border${k}Style`] !== 'none' && alpha(cs[`border${k}Color`]) > 0.04,
  );
}

export type Room = {
  /** 글자 아닌 칠한 것(그림, 상자, 단추)의 자리 */
  solid: Box[];
  /** 글자를 직접 담은 요소. 가장자리에 걸칠 때는 줄 단위로 다시 잽니다. */
  text: Element[];
  /** 화면에 붙어 있는 틀 */
  fixed: Box[];
  /** 화면 위쪽을 가로로 덮는 틀(머리글)의 아래 끝 */
  top: number;
  /**
   * 무언가를 매달 수 있는 천장: 눈에 보이는 가로 아랫변(구분선, 테두리를 두르거나 칠한 상자, 연필 상자 틀의 아랫변).
   * 모서리 둥근 곳은 빼고, 높이 없는 가로 선분(top 과 bottom 이 같음)으로 둡니다.
   */
  ceilings: Box[];
};

/**
 * 페이지를 한 번 훑습니다. 화면 높이(vh)를 기준으로 위로 up, 아래로 down 배만큼 떨어진 것까지 셉니다.
 * skip 은 손님이 떠 있는 층 자신입니다.
 */
export function measureRoom(skip: Element | null, vw: number, vh: number, reach: { up: number; down: number }): Room {
  const solid: Box[] = [];
  const text: Element[] = [];
  const fixed: Box[] = [];
  const ceilings: Box[] = [];
  const lo = -vh * reach.up;
  const hi = vh * reach.down;
  const R = NodeFilter.FILTER_REJECT;
  const S = NodeFilter.FILTER_SKIP;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, {
    acceptNode(node) {
      const el = node as HTMLElement;
      if (el === skip || el.hidden) return R;
      const cs = getComputedStyle(el);
      // 투명도는 보지 않습니다. 페이지가 열리며 서서히 나타나는 중에도 자리는 그대로 차지하기 때문입니다.
      if (cs.display === 'none') return R;
      if (cs.display === 'contents') return S;
      const r = el.getBoundingClientRect();
      if (cs.position === 'fixed') {
        // 화면 전체를 덮는 투명한 층(떠 있는 그림 층 같은 것)은 틀이 아니므로 셈하지 않습니다.
        const cover = r.width * r.height > vw * vh * 0.5;
        if (r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !cover) fixed.push(r);
        return R;
      }
      if (cs.visibility === 'hidden' || r.width === 0 || r.height === 0) return S;
      const near = r.bottom > lo && r.top < hi;
      const frame = el.getAttribute('data-ceiling');
      if (near && frame !== null) ceilings.push(segment(r, (parseFloat(frame) || 0) + 4));
      if (MEDIA.has(el.tagName.toUpperCase())) {
        if (near) solid.push(r);
        return R;
      }
      // 화면 폭을 거의 다 덮는 바탕(페이지 배경, 넓은 띠)은 빈자리를 막지 않게 건너뛰고 안을 봅니다.
      const wide = r.width > vw * 0.85;
      if (!wide && cs.overflowX !== 'visible') {
        // 넘치는 것을 잘라 내는 상자(가로 넘김 목록, 코드 칸)는 상자 크기만큼만 자리를 차지합니다.
        if (near) solid.push(r);
        return R;
      }
      // 링크(카드)는 칠이 없는 빈칸까지 누르는 자리라 통째로 차지한 것으로 봅니다.
      // 칠이나 테두리는 화면 끝에서 끝까지 깔린 바탕만 빼고 모두 셉니다(휴대폰에서는 카드도 화면 폭의 대부분을 차지합니다).
      const bleed = wide && r.left < 8 && r.right > vw - 8;
      // 아래 테두리가 있거나, 화면 끝에서 끝까지 깔린 바탕이 아닌 칠한 상자면 그 아랫변이 천장이 됩니다.
      if (near && (underline(cs) || (!bleed && alpha(cs.backgroundColor) > 0.04)))
        ceilings.push(segment(r, Math.max(parseFloat(cs.borderBottomLeftRadius) || 0, parseFloat(cs.borderBottomRightRadius) || 0) + 4));
      if (!bleed && near && (paints(cs) || el.tagName === 'A')) solid.push(r);
      if (near && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) text.push(el);
      return S;
    },
  });
  while (walker.nextNode());
  const bars = fixed.filter((b) => b.top <= 2 && b.right - b.left > vw * 0.5);
  return { solid, text, fixed, ceilings, top: Math.max(0, ...bars.map((b) => b.bottom)) };
}

/** 위아래 범위 안에서 아무것도 지나가지 않는 세로 띠들(가로 구간). pad 만큼 글과 떨어뜨립니다. */
export function freeStrips(room: Room, vw: number, pad: number): [number, number][] {
  const boxes = [...room.solid, ...room.text.map((el) => el.getBoundingClientRect())];
  const spans = boxes
    .map((b): [number, number] => [Math.max(0, b.left - pad), Math.min(vw, b.right + pad)])
    .filter(([a, b]) => b > a)
    .sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  let x = 0;
  for (const [a, b] of spans) {
    if (a > x) out.push([x, a]);
    x = Math.max(x, b);
  }
  if (x < vw) out.push([x, vw]);
  return out;
}

/** top 과 bottom 사이(화면 좌표)에 놓인 것들. 글자 줄은 실제로 글자가 놓인 길이만큼만 셉니다. */
export function inkIn(room: Room, top: number, bottom: number): Box[] {
  const out: Box[] = room.solid.filter((b) => b.bottom > top && b.top < bottom);
  const range = document.createRange();
  for (const el of room.text) {
    const r = el.getBoundingClientRect();
    if (r.bottom < top || r.top > bottom) continue;
    range.selectNodeContents(el);
    for (const b of range.getClientRects()) if (b.width > 0 && b.height > 0) out.push(b);
  }
  return out;
}

/** 지금 화면에 보이는 것들을 줄 단위로 */
export const visibleInk = (room: Room, vh: number) => inkIn(room, 0, vh);

/** 두 상자가 겹친 넓이 */
export function overlap(a: Box, b: Box) {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}
