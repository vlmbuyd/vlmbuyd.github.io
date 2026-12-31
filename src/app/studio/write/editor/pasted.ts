/**
 * 웹 화면에서 복사한 글을 붙여 넣기 전에 다듬습니다.
 * 브라우저는 고른 글자의 화면 모습(굵기, 기울기, 크기)을 통째로 적어 두므로, 제목 글꼴이 굵은 화면에서 복사하면
 * 강조하지 않은 문장까지 굵게로 읽힙니다. 글쓴이가 넣은 강조(<strong>, <em>)만 남깁니다.
 */

/** 복사할 때 브라우저가 물려받은 모습까지 모두 적어 둔 요소에만 있는 속성 */
const LOOK = /(?:^|[;\s])(?:orphans|-webkit-text-stroke-width)\s*:/i;
const ONE_LINE = 'h1, h2, h3, h4, h5, h6, summary, td, th';

/** 요소의 style 에서 강조로 읽으면 안 되는 굵기와 기울기를 뺍니다. 뺄 것이 없으면 그대로 돌려줍니다. */
export function plainLook(style: string) {
  const look = LOOK.test(style);
  return style
    .split(/;(?![^(]*\))/)
    .filter((part) => {
      const [, name, value] = /^\s*([\w-]+)\s*:\s*(.*?)\s*$/.exec(part) ?? [];
      if (name === 'font-weight') return !look && !/^5\d\d$/.test(value);
      return !(look && name === 'font-style');
    })
    .join(';');
}

export function cleanPasted(html: string) {
  // 편집기에서 복사한 글은 이미 문서의 모양 그대로입니다.
  if (/data-pm-slice/.test(html) || !/style=|&nbsp;|\u00a0/i.test(html)) return html;
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  let changed = false;
  for (const el of body.querySelectorAll<HTMLElement>('[style]')) {
    if (el.matches('b, strong, em, i')) continue;
    const style = el.getAttribute('style')!;
    const next = plainLook(style);
    if (next !== style) {
      el.setAttribute('style', next);
      changed = true;
    }
  }
  // 줄을 따로 차지하던 <span> 은 문단입니다. 그대로 두면 앞 문장의 끝과 다음 문장이 빈칸 없이 붙습니다.
  for (const el of body.querySelectorAll<HTMLElement>('span[style]')) {
    if (el.style.display !== 'block' || !el.textContent!.trim()) continue;
    if (el.closest(ONE_LINE)) {
      if (el.nextSibling) el.after(' ');
    } else {
      const p = document.createElement('p');
      p.append(...el.childNodes);
      el.replaceWith(p);
    }
    changed = true;
  }
  // 짧은 끝말이 혼자 떨어지지 않게 화면에서만 붙여 둔 빈칸을 보통 빈칸으로 돌립니다.
  const texts = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const node = texts.currentNode as Text;
    if (node.parentElement!.closest('pre, code')) continue;
    const next = node.data.replace(/(?<=\S)\u00a0(?=\S)/g, ' ');
    if (next !== node.data) {
      node.data = next;
      changed = true;
    }
  }
  return changed ? body.innerHTML : html;
}
