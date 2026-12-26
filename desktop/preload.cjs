const { contextBridge, ipcRenderer } = require('electron');
if (process.isMainFrame && location.protocol === 'yuwol:' && location.host === 'studio' && location.pathname === '/studio/write/') {
  const on = (name, fn) => {
    const listener = (_event, ...args) => fn(...args);
    ipcRenderer.on('studio:' + name, listener);
    return () => ipcRenderer.removeListener('studio:' + name, listener);
  };
  contextBridge.exposeInMainWorld('studio', {
    status: () => ipcRenderer.invoke('studio:status'),
    ask: (id, text, model) => ipcRenderer.invoke('studio:ask', id, text, model),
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
