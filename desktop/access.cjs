const path = require('node:path');
const page = 'yuwol://studio/studio/write/';
const site = 'https://vlmbuyd.github.io';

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

// 세션 표시가 있는 편집기 요청에만 비밀값을 넣는다.
function githubRoute(url, method) {
  const target = new URL(url);
  if (target.origin !== 'https://api.github.com' || target.username || target.password) return false;
  const p = target.pathname;
  if (method === 'GET' && (p === '/user' || /^\/repos\/vlmbuyd\/writing-skill\/(commits\/HEAD|contents\/.+)$/.test(p))) return true;
  const base = '/repos/vlmbuyd/vlmbuyd.github.io/';
  if (!p.startsWith(base)) return false;
  const route = p.slice(base.length);
  switch (method) {
    case 'GET': return /^(git\/|contents\/content\/)/.test(route);
    case 'POST': return /^git\/(blobs|trees|commits)$/.test(route);
    case 'PATCH': return route === 'git/refs/heads/main';
    case 'PUT': return /^contents\/content\/drafts\/.+\.md$/.test(route);
    default: return false;
  }
}
module.exports = { page, site, isEditor, localFile, githubRoute };
