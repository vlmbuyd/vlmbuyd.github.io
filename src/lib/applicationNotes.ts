/**
 * 회사별 포트폴리오 관리 화면(/studio/portfolios)이 쓰는 목록과 기록.
 * 목록은 저장소의 content/applications 에서 읽고, 제출 상태는 이 브라우저에만 둡니다.
 * 저장소와 사이트는 누구나 볼 수 있으므로 상태를 파일로 옮기지 않습니다.
 */
import { load } from 'js-yaml';
import { LOGO_FILE } from './schema';
import { splitPost } from '../app/studio/write/lib/frontmatter';

export type Listed = { id: string; company?: string; position?: string; logo?: string; art?: { motif: string; color?: string }; draft: boolean };

const word = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

/** 포트폴리오 파일의 머리말에서 목록에 보일 칸만 꺼냅니다. 머리말을 읽지 못해도 목록에서 빠지지 않습니다. */
export function readListed(id: string, text: string): Listed {
  let d: Record<string, unknown> = {};
  try {
    d = (load(splitPost(text).frontMatter) as Record<string, unknown>) ?? {};
  } catch {}
  const logo = word(d.logo);
  const art = d.art && typeof d.art === 'object' ? (d.art as { motif?: unknown; color?: unknown }) : undefined;
  const motif = word(art?.motif);
  return {
    id,
    company: word(d.company),
    position: word(d.position),
    logo: logo && LOGO_FILE.test(logo) ? logo : undefined,
    art: motif ? { motif, color: word(art?.color) } : undefined,
    draft: d.draft === true,
  };
}

export const STATES = ['준비 중', '완료'] as const;
export type State = (typeof STATES)[number];
export type States = Record<string, State>;

/** 상태를 다섯 가지로 나누던 때의 이름. 모두 낸 뒤의 상태라 완료로 읽습니다. */
const SENT = ['제출함', '면접 진행 중', '합격', '불합격'];

/** 저장해 둔 글자를 회사마다의 제출 상태로 풉니다. 예전에 낸 날, 메모와 함께 저장한 기록에서도 상태만 꺼냅니다. */
export function parseStates(raw: string | null): States {
  try {
    const all = JSON.parse(raw ?? '{}') as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(all).flatMap(([id, v]) => {
        const kept = typeof v === 'string' ? v : (v as { state?: unknown } | null)?.state;
        const state = SENT.includes(kept as string) ? '완료' : STATES.find((x) => x === kept);
        return state ? [[id, state]] : [];
      }),
    );
  } catch {
    return {};
  }
}

export const isCommon = (a: Listed) => a.id === 'base';
export const stateOf = (a: Listed, states: States): State => states[a.id] ?? STATES[0];

/** 상태 차례로, 같은 상태에서는 이름순으로 둡니다. 회사를 정하지 않은 공통 포트폴리오는 맨 뒤입니다. */
export function inOrder(list: Listed[], states: States) {
  const at = (a: Listed) => (isCommon(a) ? STATES.length : STATES.indexOf(stateOf(a, states)));
  return [...list].sort((a, b) => at(a) - at(b) || (a.company ?? a.id).localeCompare(b.company ?? b.id, 'ko'));
}

/** 상태마다의 회사 수 */
export function stateCounts(list: Listed[], states: States) {
  const companies = list.filter((a) => !isCommon(a));
  return STATES.map((state) => ({ state, count: companies.filter((a) => stateOf(a, states) === state).length }));
}
