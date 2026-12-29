const { app, Menu, shell } = require('electron');

/** 단축키는 편집기와 겹치지 않는 것만 메뉴가 받습니다. 나머지는 알려 주기만 하고 편집기가 처리합니다. */
function template(send, releases) {
  const command = (label, name, accelerator, shown) => ({ label, accelerator, registerAccelerator: !shown, click: () => send(name) });
  /** 메뉴에는 보이지 않고 단축키만 받습니다. */
  const hidden = (name, accelerator) => ({ ...command(name, name, accelerator), visible: false });
  const mac = process.platform === 'darwin';
  return [
    ...(mac ? [{
      label: '6log',
      submenu: [
        { role: 'about', label: '6log에 관하여' },
        { label: '업데이트 확인하고 설치', click: () => send('update') },
        { type: 'separator' },
        command('설정', 'settings', 'Command+,'),
        { type: 'separator' },
        { role: 'hide', label: '6log 가리기' }, { role: 'hideOthers', label: '다른 앱 가리기' }, { role: 'unhide', label: '모두 보기' },
        { type: 'separator' },
        { role: 'quit', label: '6log 끝내기' },
      ],
    }] : []),
    {
      label: '파일',
      submenu: [
        command('새 페이지', 'new', 'CommandOrControl+N'),
        command('새 탭', 'tab-new', 'CommandOrControl+T'),
        command('찾아서 열기', 'search', 'CommandOrControl+K', true),
        { type: 'separator' },
        command('마크다운이나 노션에서 가져오기', 'import'),
        command('보관함 폴더 열기', 'vault'),
        { type: 'separator' },
        command('발행', 'publish', 'CommandOrControl+Shift+Enter', true),
        { type: 'separator' },
        command('탭 닫기', 'tab-close', 'CommandOrControl+W'),
        command('다른 탭 모두 닫기', 'tab-others', 'CommandOrControl+Alt+W'),
        command('닫은 탭 다시 열기', 'tab-reopen', 'CommandOrControl+Shift+T'),
        { role: 'close', label: '창 닫기', accelerator: 'CommandOrControl+Shift+W' },
      ],
    },
    {
      label: '편집',
      submenu: [
        { role: 'undo', label: '되돌리기' }, { role: 'redo', label: '다시 하기' }, { type: 'separator' },
        { role: 'cut', label: '오려두기' }, { role: 'copy', label: '복사' }, { role: 'paste', label: '붙여넣기' },
        { role: 'pasteAndMatchStyle', label: '서식 없이 붙여넣기' }, { role: 'selectAll', label: '모두 고르기' },
        { type: 'separator' },
        command('본문에서 찾기', 'find', 'CommandOrControl+F', true),
        command('찾아 바꾸기', 'replace', 'CommandOrControl+Alt+F', true),
      ],
    },
    {
      label: '보기',
      submenu: [
        command('사이드바', 'sidebar', 'CommandOrControl+\\'),
        command('뒤로', 'back', 'CommandOrControl+['),
        command('앞으로', 'forward', 'CommandOrControl+]'),
        command('홈', 'home', 'CommandOrControl+Shift+H'),
        command('글쓰기', 'compose'),
        command('AI와 이야기하기', 'chat', 'CommandOrControl+Shift+J'),
        { type: 'separator' },
        command('테마 바꾸기', 'theme', 'CommandOrControl+Shift+L'),
        { role: 'resetZoom', label: '원래 크기' }, { role: 'zoomIn', label: '크게' }, { role: 'zoomOut', label: '작게' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '전체 화면' },
        ...(app.isPackaged ? [] : [{ role: 'toggleDevTools', label: '개발자 도구' }]),
      ],
    },
    { label: '윈도우', submenu: [
      { role: 'minimize', label: '최소화' }, { role: 'zoom', label: '확대/축소' }, { type: 'separator' },
      command('다음 탭', 'tab-next', 'Control+Tab'), command('이전 탭', 'tab-back', 'Control+Shift+Tab'),
      hidden('tab-next', 'CommandOrControl+Shift+]'), hidden('tab-back', 'CommandOrControl+Shift+['),
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => hidden(`tab-${n}`, `CommandOrControl+${n}`)),
      ...(mac ? [{ type: 'separator' }, { role: 'front', label: '앞으로 가져오기' }] : []),
    ] },
    { label: '도움말', submenu: [command('단축키와 쓰는 법', 'help', 'Shift+CommandOrControl+/', true), { label: '바뀐 점 보기', click: () => void shell.openExternal(releases) }] },
  ];
}

exports.install = (send, releases) => Menu.setApplicationMenu(Menu.buildFromTemplate(template(send, releases)));

/** 글과 입력 칸에서 오른쪽 단추를 누르면 뜨는 메뉴 */
exports.context = (contents) => contents.on('context-menu', (_event, p) => {
  if (!p.isEditable && !p.selectionText) return;
  Menu.buildFromTemplate([
    ...(p.isEditable ? [{ role: 'cut', label: '오려두기', enabled: p.editFlags.canCut }] : []),
    { role: 'copy', label: '복사', enabled: p.editFlags.canCopy },
    ...(p.isEditable ? [{ role: 'paste', label: '붙여넣기' }, { role: 'pasteAndMatchStyle', label: '서식 없이 붙여넣기' }] : []),
  ]).popup();
});
