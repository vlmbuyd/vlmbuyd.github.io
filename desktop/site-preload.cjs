const { ipcRenderer } = require('electron');
// 블로그가 주인인지 확인할 때 쓰는 자리에 토큰 대신 표시만 둡니다. 연결을 끊으면 표시도 지웁니다.
if (process.isMainFrame && location.origin === 'https://vlmbuyd.github.io') {
  const key = 'site-editor:github-token';
  try {
    const mark = ipcRenderer.sendSync('site:session');
    if (mark) localStorage.setItem(key, mark);
    else localStorage.removeItem(key);
  } catch {}
}
