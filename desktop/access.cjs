const path = require('node:path');
const page = 'yuwol://studio/studio/write/';
const site = 'https://vlmbuyd.github.io';
/** 렌더러가 토큰 대신 보내는 표시. 메인 프로세스가 허용한 요청에서만 진짜 토큰으로 바꿉니다. */
const SESSION = 'desktop-session';

function isEditor(url) {
  const target = new URL(url);
  target.search = target.hash = '';
  return target.href === page;
}

function localFile(url, root) {
  const target = new URL(url);
  if (target.protocol !== 'yuwol:' || target.host !== 'studio') return;
  let name;
  try { name = decodeURIComponent(target.pathname); } catch { return; }
  if (name.includes('\0') || name.includes('\\') || name.split('/').includes('..')) return;
  if (isEditor(url)) name = '/studio/write/index.html';
  else if (!name.startsWith('/_next/static/') && !/\.(png|jpe?g|webp|gif|ico|svg|avif)$/i.test(name)) return;
  return path.join(root, name);
}

const REPO = '/repos/vlmbuyd/vlmbuyd.github.io/';

function api(url) {
  const target = new URL(url);
  if (target.origin !== 'https://api.github.com' || target.username || target.password) return;
  // %2e%2e 처럼 바꿔 적은 상위 경로로 다른 API에 닿지 못하게 합니다.
  let p;
  try { p = decodeURIComponent(target.pathname); } catch { return; }
  return p.split('/').includes('..') ? undefined : p;
}

// 두 화면이 함께 쓰는 길: 글을 읽고, main에 커밋 하나를 쌓습니다.
function gitRoute(p, method) {
  if (method === 'GET' && p === '/user') return true;
  if (!p.startsWith(REPO)) return false;
  const route = p.slice(REPO.length);
  switch (method) {
    case 'GET': return route.startsWith('git/') || /^contents\/(content|src\/data)\//.test(route);
    case 'POST': return /^git\/(blobs|trees|commits)$/.test(route);
    case 'PATCH': return route === 'git/refs/heads/main';
    default: return false;
  }
}

/** 편집기 화면에서 토큰을 쓸 수 있는 요청 */
function githubRoute(url, method) {
  const p = api(url);
  if (!p) return false;
  if (gitRoute(p, method)) return true;
  if (method === 'GET') return /^\/repos\/vlmbuyd\/writing-skill\/(commits\/HEAD|contents\/.+)$/.test(p);
  return method === 'PUT' && p.startsWith(REPO) && /^contents\/content\/drafts\/.+\.md$/.test(p.slice(REPO.length));
}

/** 블로그 화면(문구, 일기, 컨셉 맵 편집)에서 토큰을 쓸 수 있는 요청 */
function siteRoute(url, method) {
  const p = api(url);
  if (!p) return false;
  if (gitRoute(p, method)) return true;
  return method === 'PUT' && p.startsWith(REPO) && /^contents\/(content\/.+\.(md|canvas)|src\/data\/[\w-]+\.json)$/.test(p.slice(REPO.length));
}

/** 앱 안에서 여는 블로그 주소. 편집기 주소는 앱의 편집기로 넘깁니다. */
function siteTarget(url) {
  let target;
  try { target = new URL(url, site); } catch { return { kind: 'block' }; }
  if (target.origin === site) return /^\/studio\/write\/?$/.test(target.pathname) ? { kind: 'write', search: target.search } : { kind: 'site', url: target.href };
  return target.protocol === 'https:' ? { kind: 'external', url: target.href } : { kind: 'block' };
}

module.exports = { page, site, SESSION, isEditor, localFile, githubRoute, siteRoute, siteTarget };
