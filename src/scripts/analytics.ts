/**
 * PostHog 연결.
 * 빌드에 키가 없거나 로컬 미리보기라면 SDK를 불러오지 않습니다.
 * 세션 리플레이는 연결한 프로젝트에서도 켜야 합니다.
 */
import type { PostHog } from 'posthog-js';
import { keepMotions } from './replay';

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST;
let enabled = !!KEY && !!HOST && typeof location !== 'undefined' && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

type Props = Record<string, unknown>;
let ph: PostHog | undefined;
const queue: [string, Props][] = [];

export function track(event: string, props: Props = {}) {
  if (!enabled) return;
  // 링크, 자료 제목, 본문 대신 동작과 분류만 분석합니다.
  const { title, label, href, ...data } = props;
  if (ph) {
    if (event === 'theme_toggle') ph.register({ theme: data.theme });
    ph.capture(event, data);
  } else queue.push([event, data]);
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
  const target = e.target;
  if (!(target instanceof Element)) return;
  const tagged = target.closest<HTMLElement>('[data-ph]');
  if (tagged?.dataset.ph) track(tagged.dataset.ph, { ...propsOf(tagged), page: location.pathname });

  const a = target.closest<HTMLAnchorElement>('a[href]');
  if (!a) return;
  if (a.protocol === 'mailto:') {
    track('contact_click', { channel: 'email', page: location.pathname });
  } else if (/^https?:$/.test(a.protocol) && a.host !== location.host) {
    const host = a.host;
    const channel = /linkedin/.test(host) ? 'linkedin' : /github/.test(host) ? 'github' : /velog/.test(host) ? 'velog' : undefined;
    track('outbound_click', { host, channel, page: location.pathname });
  }
}

/** 글 끝까지 읽었는지. 페이지가 바뀔 때마다 부릅니다. */
export function watchReadEnd() {
  if (!enabled || !('IntersectionObserver' in window)) return;
  const end = document.querySelector<HTMLElement>('[data-read-end]');
  if (!end) return;
  const page = location.pathname;
  let active = true;
  const io = new IntersectionObserver(([e]) => {
    if (!active || !e.isIntersecting || location.pathname !== page) return;
    active = false;
    track('post_read_complete', { slug: end.dataset.readEnd, page });
    io.disconnect();
  });
  io.observe(end);
  return () => {
    active = false;
    io.disconnect();
  };
}

let started = false;
export async function initAnalytics() {
  if (started || !enabled || !KEY || !HOST) return;
  started = true;
  document.addEventListener('click', onClick, { capture: true });
  const sdk = await import('posthog-js').catch(() => null);
  if (!sdk) {
    document.removeEventListener('click', onClick, true);
    queue.length = 0;
    enabled = false;
    return;
  }
  const posthog = sdk.default;
  keepMotions();
  posthog.init(KEY, {
    api_host: HOST,
    defaults: '2025-05-24',
    capture_pageview: 'history_change',
    capture_pageleave: true,
    autocapture: true,
    mask_all_text: true,
    mask_all_element_attributes: true,
    mask_personal_data_properties: true,
    disable_capture_url_hashes: true,
    property_denylist: ['$external_click_url', '$title'],
    enable_heatmaps: true,
    person_profiles: 'identified_only',
    // 공개 본문은 그대로 녹화하고, 입력값은 캔버스의 검색과 편집 칸에서만 보여 줍니다.
    session_recording: {
      // 캔버스로 그린 그림(첫 화면의 방, 소개 표지와 이야기, 밤 언덕, 사진첩)도 화면 그대로 녹화합니다. 바뀐 장면만 보내고, 방문자의 데이터를 아끼려 1초에 두 장, 조금 줄인 크기로 보냅니다.
      captureCanvas: { recordCanvas: true, canvasFps: 2, canvasQuality: '0.4' },
      canvasCapture: { resolutionScale: 0.75 },
      // 영상의 첫 장면 주소는 녹화기가 온전한 주소로 바꿔 주지 않아 다시 볼 때 까맣게 나옵니다.
      maskAttributeFn: (name, value) => (name === 'poster' ? new URL(value, location.href).href : value),
      maskAllInputs: true,
      maskInputFn: (text, el) =>
        el?.matches('[data-canvas] :is(input[type="search"], input:not([type]), input[type="text"], input[type="url"], textarea)')
          ? text
          : '*'.repeat(text.length),
    },
  });
  posthog.register({ theme: document.documentElement.dataset.theme ?? 'dark' });
  ph = posthog;
  for (const [ev, p] of queue.splice(0)) ph.capture(ev, p);
}
