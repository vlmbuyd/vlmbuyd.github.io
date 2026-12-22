import { plainRuns } from './plainRuns';

type Live = string | ((html: string, res: Response) => boolean);

/**
 * 고친 글이 새로 배포됐는지 알아보는 법. 고친 글은 제목이 이미 사이트에 있으니 제목만 찾으면 늘 '올라왔다' 가 됩니다.
 * 새로 쓴 구절이 있으면 그 구절을 찾고, 없으면(지우기만 했으면) 페이지가 커밋한 뒤에 만들어졌는지 봅니다.
 */
export function liveAfterEdit(before: string, after: string, since = Date.now()): Live {
  const old = plainRuns(before).join('\n');
  const fresh = plainRuns(after).filter((run) => run.length >= 8 && run.includes(' ') && !old.includes(run)).sort((a, b) => b.length - a.length)[0];
  if (fresh) return fresh.slice(0, 40).trim();
  return (_html, res) => Date.parse(res.headers.get('last-modified') ?? '') >= since - 60_000;
}

/** 배포가 끝나 새 글이 사이트에 보이는지 확인합니다. 공개된 페이지를 읽기만 해서 따로 권한이 필요 없습니다. */
export async function waitForLive(url: string, expect: Live, signal?: AbortSignal) {
  const started = Date.now();
  while (Date.now() - started < 8 * 60_000) {
    if (signal?.aborted) return false;
    try {
      const res = await fetch(`${url}?v=${Date.now()}`, { cache: 'no-store', signal });
      if (res.ok) {
        const html = await res.text();
        if (typeof expect === 'string' ? html.includes(expect) : expect(html, res)) return true;
      }
    } catch {
      /* 아직 없으면 조금 뒤 다시 봅니다. */
    }
    await new Promise((r) => setTimeout(r, 10_000));
  }
  return false;
}
