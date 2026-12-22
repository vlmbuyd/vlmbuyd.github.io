const LIST = 'https://api.github.com/repos/vlmbuyd/vlmbuyd.github.io/releases?per_page=20';
const TAG = /^desktop-v(\d+)\.(\d+)\.(\d+)$/;

const parts = version => version.split('.').map(Number);
function newer(a, b) {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

/** 릴리즈 목록에서 지금 판보다 새 앱을 찾습니다. */
function latest(releases, current) {
  let found = null;
  for (const release of Array.isArray(releases) ? releases : []) {
    if (release.draft || release.prerelease || !TAG.test(release.tag_name ?? '')) continue;
    const version = release.tag_name.slice('desktop-v'.length);
    if (newer(version, found?.version ?? current)) found = { version, url: `https://github.com/vlmbuyd/vlmbuyd.github.io/releases/tag/${release.tag_name}` };
  }
  return found;
}

async function check(current, get = fetch) {
  const res = await get(LIST, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error('GitHub에서 새 버전을 확인하지 못했어요.');
  return latest(await res.json(), current);
}

module.exports = { check, latest, newer };
