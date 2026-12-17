/**
 * PostHog 연결.
 * PUBLIC_POSTHOG_KEY가 없으면 아무것도 불러오지 않고, 이벤트는 조용히 버려집니다.
 * 페이지 이동(View Transitions)은 history 변경으로 잡아 $pageview와 $pageleave를 남기고,
 * 세션 리플레이와 히트맵도 함께 켭니다.
 */
import type { PostHog } from 'posthog-js';

const KEY = import.meta.env.PUBLIC_POSTHOG_KEY as string | undefined;
const HOST = (import.meta.env.PUBLIC_POSTHOG_HOST as string | undefined) || 'https://us.i.posthog.com';

type Props = Record<string, unknown>;
let ph: PostHog | undefined;
const queue: [string, Props][] = [];

export function track(event: string, props: Props = {}) {
  if (!KEY) return;
  if (ph) ph.capture(event, props);
  else queue.push([event, props]);
}

/** data-ph-foo="bar" 를 { foo: 'bar' } 로 모읍니다. */
function propsOf(el: HTMLElement): Props {
  const out: Props = {};
  for (const [k, v] of Object.entries(el.dataset)) {
    if (k.startsWith('ph') && k.length > 2) out[k[2].toLowerCase() + k.slice(3)] = v;
  }
  return out;
}

function onClick(e: MouseEvent) {
  const target = e.target as HTMLElement | null;
  const tagged = target?.closest<HTMLElement>('[data-ph]');
  if (tagged?.dataset.ph) track(tagged.dataset.ph, { ...propsOf(tagged), page: location.pathname });

  const a = target?.closest<HTMLAnchorElement>('a[href]');
  if (!a) return;
  const href = a.getAttribute('href') ?? '';
  const label = a.textContent?.replace(/\s+/g, ' ').trim().slice(0, 80);
  if (href.startsWith('mailto:')) {
    track('contact_click', { channel: 'email', page: location.pathname });
  } else if (/^https?:/.test(href) && new URL(href).host !== location.host) {
    const host = new URL(href).host;
    const channel = /linkedin/.test(host) ? 'linkedin' : /github/.test(host) ? 'github' : /velog/.test(host) ? 'velog' : undefined;
    track('outbound_click', { href, host, label, channel, page: location.pathname });
  }
}

/** 글 끝까지 읽었는지 */
function watchReadEnd() {
  const end = document.querySelector<HTMLElement>('[data-read-end]');
  if (!end) return;
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    track('post_read_complete', { slug: end.dataset.readEnd, page: location.pathname });
    io.disconnect();
  });
  io.observe(end);
}

export async function initAnalytics() {
  document.addEventListener('click', onClick, { capture: true });
  document.addEventListener('astro:page-load', watchReadEnd);
  if (!KEY) return;
  const { default: posthog } = await import('posthog-js');
  posthog.init(KEY, {
    api_host: HOST,
    defaults: '2025-05-24',
    capture_pageview: 'history_change',
    capture_pageleave: true,
    autocapture: true,
    enable_heatmaps: true,
    person_profiles: 'identified_only',
    session_recording: { maskAllInputs: true },
  });
  posthog.register({ theme: document.documentElement.dataset.theme ?? 'dark' });
  ph = posthog;
  for (const [ev, p] of queue.splice(0)) ph.capture(ev, p);
}
