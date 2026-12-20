/** 배포가 끝나 새 글이 사이트에 보이는지 확인합니다. 같은 사이트라 따로 권한이 필요 없습니다. */
export async function waitForLive(url: string, expect: string, signal?: AbortSignal) {
  const started = Date.now();
  while (Date.now() - started < 8 * 60_000) {
    if (signal?.aborted) return false;
    try {
      const res = await fetch(`${url}?v=${Date.now()}`, { cache: 'no-store', signal });
      if (res.ok && (await res.text()).includes(expect)) return true;
    } catch {
      /* 아직 없으면 조금 뒤 다시 봅니다. */
    }
    await new Promise((r) => setTimeout(r, 10_000));
  }
  return false;
}
