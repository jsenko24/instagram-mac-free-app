// Przechwytuje powiadomienia strony, żeby pokazać je jako natywne powiadomienia macOS.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('__igNotify', (title, body) => {
  ipcRenderer.send('ig:notify', { title: String(title).slice(0, 120), body: String(body).slice(0, 300) });
});

contextBridge.executeInMainWorld({
  func: () => {
    const send = (title, options) => window.__igNotify(title || '', (options && options.body) || '');
    class MacNotification extends EventTarget {
      constructor(title, options) { super(); this.title = title; this.onclick = null; send(title, options); }
      close() {}
      static get permission() { return 'granted'; }
      static requestPermission(cb) { if (cb) cb('granted'); return Promise.resolve('granted'); }
    }
    window.Notification = MacNotification;
    if (window.ServiceWorkerRegistration) {
      ServiceWorkerRegistration.prototype.showNotification = function (title, options) {
        send(title, options);
        return Promise.resolve();
      };
    }
  }
});
