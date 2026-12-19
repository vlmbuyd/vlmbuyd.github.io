const { contextBridge, ipcRenderer } = require('electron');
if (process.isMainFrame && location.protocol === 'yuwol:' && location.host === 'studio' && location.pathname === '/studio/write/') {
  contextBridge.exposeInMainWorld('studio', {
    status: () => ipcRenderer.invoke('studio:status'),
    ask: (id, text) => ipcRenderer.invoke('studio:ask', id, text),
    cancel: id => ipcRenderer.send('studio:cancel', id),
    token: value => ipcRenderer.invoke('studio:token', value),
    writing: () => ipcRenderer.invoke('studio:writing'),
    onClose: save => {
      const listener = async () => {
        let ok = false;
        try { ok = await save(); } finally { ipcRenderer.send('studio:saved', ok); }
      };
      ipcRenderer.on('studio:save', listener);
      return () => ipcRenderer.removeListener('studio:save', listener);
    },
  });
}
