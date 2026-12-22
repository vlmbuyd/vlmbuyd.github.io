'use client';
/**
 * 메일 주소를 복사하는 링크. 누르면 메일 앱을 띄우지 않고 주소를 복사한 뒤 쪽지(Toast)로 알립니다.
 * 스크립트가 없거나 새 창으로 열려는 클릭이면 여느 메일 링크처럼 움직입니다.
 */
import type { ComponentProps, MouseEvent } from 'react';
import { SITE } from '@/data/site';
import { toast } from './Toast';

async function copy(text: string) {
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

export default function CopyMail(props: Omit<ComponentProps<'a'>, 'href' | 'onClick'>) {
  const mail = SITE.links.email;
  const onClick = async (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (await copy(mail)) toast('메일 주소가 복사되었습니다.', mail);
    else toast('복사하지 못했습니다. 아래 주소로 연락해 주세요.', mail);
  };
  return <a aria-label={`메일 주소 복사 (${mail})`} {...props} href={`mailto:${mail}`} onClick={onClick} />;
}
