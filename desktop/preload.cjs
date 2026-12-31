const { contextBridge, ipcRenderer } = require('electron');
if (process.isMainFrame && location.protocol === 'yuwol:' && location.host === 'studio' && location.pathname === '/studio/write/') {
  const on = (name, fn) => {
    const listener = (_event, ...args) => fn(...args);
    ipcRenderer.on('studio:' + name, listener);
    return () => ipcRenderer.removeListener('studio:' + name, listener);
  };
  contextBridge.exposeInMainWorld('studio', {
    ai: {
      state: ai => ipcRenderer.invoke('studio:ai-state', ai),
      models: ai => ipcRenderer.invoke('studio:ai-models', ai),
      key: (ai, value, url) => ipcRenderer.invoke('studio:ai-key', ai, value, url),
    },
    mcp: {
      setup: () => ipcRenderer.invoke('studio:mcp-setup'),
      state: () => ipcRenderer.invoke('studio:mcp-state'),
      connect: id => ipcRenderer.invoke('studio:mcp-connect', id),
      /** 다른 AI의 부탁을 받을 준비가 됐다고 알리고, 부탁마다 run 이 돌려준 것을 답으로 보냅니다. */
      onCall: run => {
        const stop = on('mcp-call', ask => run(ask).then(content => ({ content }), error => ({ error: error?.message || '마치지 못했습니다.' })).then(answer => ipcRenderer.send('studio:mcp-answer', ask.id, answer)));
        ipcRenderer.send('studio:mcp-ready');
        return stop;
      },
      received: () => ipcRenderer.invoke('studio:mcp-received'),
      taken: name => ipcRenderer.invoke('studio:mcp-taken', name),
    },
    ask: (id, text, ai, model, pictures) => ipcRenderer.invoke('studio:ask', id, text, ai, model, pictures),
    look: bytes => ipcRenderer.invoke('studio:look', bytes),
    onPart: run => on('ask-part', run),
    cancel: id => ipcRenderer.send('studio:cancel', id),
    token: value => ipcRenderer.invoke('studio:token', value),
    writing: () => ipcRenderer.invoke('studio:writing'),
    onClose: save => on('save', async () => {
      let ok = false;
      try { ok = await save(); } finally { ipcRenderer.send('studio:saved', ok); }
    }),
    onCommand: run => on('command', run),
    site: {
      open: path => ipcRenderer.send('studio:site-open', path),
      bounds: rect => ipcRenderer.send('studio:site-bounds', rect),
      go: action => ipcRenderer.send('studio:site-go', action),
      shot: rect => ipcRenderer.invoke('studio:site-shot', rect),
      read: () => ipcRenderer.invoke('studio:site-read'),
      diary: patch => ipcRenderer.invoke('studio:site-diary', patch),
      onState: run => on('site-state', run),
    },
    vault: {
      save: note => ipcRenderer.invoke('studio:vault-save', note),
      image: (name, bytes) => ipcRenderer.invoke('studio:vault-image', name, bytes),
      remove: id => ipcRenderer.invoke('studio:vault-remove', id),
      open: () => ipcRenderer.invoke('studio:vault-open'),
    },
    link: (url, withImage) => ipcRenderer.invoke('studio:link', url, withImage),
    version: () => ipcRenderer.invoke('studio:version'),
    update: () => ipcRenderer.invoke('studio:update'),
    install: () => ipcRenderer.invoke('studio:update-install'),
    onInstall: run => on('update-progress', run),
  });
}
