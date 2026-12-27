const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('accounts', {
  onUpdate: cb => ipcRenderer.on('accounts', (_e, state) => cb(state)),
  menu: () => ipcRenderer.send('ui:menu'),
  rename: (id, name) => ipcRenderer.send('ui:rename', id, name)
});
