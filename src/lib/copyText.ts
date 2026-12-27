/** 글자를 복사합니다. 클립보드를 쓸 수 없는 브라우저에서는 보이지 않는 입력칸으로 복사하고, 됐는지를 돌려줍니다. */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
    area.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.append(area);
    const back = document.activeElement;
    area.select();
    const done = document.execCommand('copy');
    area.remove();
    if (back instanceof HTMLElement) back.focus({ preventScroll: true });
    return done;
  }
}
