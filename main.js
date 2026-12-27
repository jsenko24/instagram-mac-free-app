const {
  app, BaseWindow, WebContentsView, Menu, MenuItem, Notification, ipcMain, session, shell,
  systemPreferences, nativeTheme, clipboard, desktopCapturer, dialog
} = require('electron');
const fs = require('fs');
const path = require('path');

const HOME = 'https://www.instagram.com/';
const INBOX = `${HOME}direct/inbox/`;
const BAR = 38;

let mainWindow;
let bar; // cienka górna belka z nazwą konta
let quitting = false;
let unlocked = false;
const views = new Map(); // id konta -> { view, unread, lastPageNotification }

// Instagram ma widzieć zwykłego Chrome'a, nie "Electron".
app.userAgentFallback = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome.split('.')[0]}.0.0.0 Safari/537.36`;

const defaults = { notifications: true, privatePreview: false, touchID: false, theme: 'dark', alwaysOnTop: false, zoom: 0, bounds: null, active: 'p1',
  accounts: [
    { id: 'p1', name: 'Prywatne' }, { id: 'f1pl', name: 'Firma PL' }, { id: 'f1en', name: 'Firma EN' }
  ] };
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
let settings = { ...defaults };
function loadSettings() {
  try { settings = { ...defaults, ...JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) }; } catch { /* pierwsze uruchomienie */ }
}
function save(patch) {
  settings = { ...settings, ...patch };
  fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2));
}

function parse(url) { try { return new URL(url); } catch { return null; } }
const within = (host, domain) => host === domain || host.endsWith(`.${domain}`);
function isMeta(url) {
  const u = parse(url);
  return !!u && u.protocol === 'https:' && ['instagram.com', 'facebook.com'].some(d => within(u.hostname, d));
}

// Linki z czatów otwierają się w domyślnej przeglądarce.
function openOutside(url) {
  let u = parse(url);
  if (u && u.hostname === 'l.instagram.com' && u.searchParams.get('u')) u = parse(u.searchParams.get('u'));
  if (u && ['http:', 'https:', 'mailto:'].includes(u.protocol)) shell.openExternal(u.href);
}

const partition = id => `persist:ig-${id}`;
const account = id => settings.accounts.find(a => a.id === id);
const current = () => views.get(settings.active).view.webContents;

// Każde konto ma osobną sesję, więc wszystkie są zalogowane jednocześnie.
function setupSession(id) {
  const ses = session.fromPartition(partition(id));
  const allowed = ['media', 'notifications', 'fullscreen', 'clipboard-sanitized-write', 'clipboard-read', 'speaker-selection', 'display-capture'];

  ses.setPermissionRequestHandler(async (wc, permission, callback, details) => {
    if (!isMeta(details.requestingUrl || wc.getURL()) || !allowed.includes(permission)) return callback(false);
    if (permission === 'media') {
      const types = details.mediaTypes || [];
      if (types.includes('audio') && !(await systemPreferences.askForMediaAccess('microphone'))) return callback(false);
      if (types.includes('video') && !(await systemPreferences.askForMediaAccess('camera'))) return callback(false);
    }
    callback(true);
  });
  ses.setPermissionCheckHandler((_wc, permission, origin) => isMeta(origin) && allowed.includes(permission));

  // Udostępnianie ekranu w rozmowie wideo (systemowy wybór okna).
  ses.setDisplayMediaRequestHandler(async (_request, callback) => {
    try {
      const [screen] = await desktopCapturer.getSources({ types: ['screen'] });
      callback(screen ? { video: screen } : {});
    } catch { callback({}); }
  }, { useSystemPicker: true });

  ses.setSpellCheckerLanguages(['pl', 'en-US']);
}

const webPreferences = id => ({
  partition: partition(id),
  preload: path.join(__dirname, 'preload.js'),
  contextIsolation: true,
  sandbox: true,
  spellcheck: true,
  backgroundThrottling: false
});

function contextMenu(wc, params) {
  const menu = new Menu();
  const add = item => menu.append(new MenuItem(item));
  for (const word of params.dictionarySuggestions) add({ label: word, click: () => wc.replaceMisspelling(word) });
  if (params.dictionarySuggestions.length) add({ type: 'separator' });
  if (params.isEditable) add({ label: 'Wytnij', role: 'cut' });
  if (params.isEditable || params.selectionText) add({ label: 'Kopiuj', role: 'copy' });
  if (params.isEditable) add({ label: 'Wklej', role: 'paste' });
  if (params.linkURL) add({ label: 'Kopiuj link', click: () => clipboard.writeText(params.linkURL) });
  if (params.mediaType === 'image') {
    add({ label: 'Kopiuj zdjęcie', click: () => wc.copyImageAt(params.x, params.y) });
    add({ label: 'Zapisz zdjęcie…', click: () => wc.downloadURL(params.srcURL) });
  }
  if (menu.items.length) menu.popup();
}

// Wspólne zasady dla okna głównego i okien rozmów.
function wire(wc, id) {
  wc.on('context-menu', (_e, params) => contextMenu(wc, params));
  wc.setWindowOpenHandler(({ url }) => {
    // Rozmowa otwiera się jako osobne okno i musi zachować połączenie ze stroną.
    if (url === 'about:blank' || isMeta(url) && parse(url).hostname !== 'l.instagram.com') {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: { width: 980, height: 700, title: 'Instagram', backgroundColor: '#000000', webPreferences: webPreferences(id) }
      };
    }
    openOutside(url);
    return { action: 'deny' };
  });
  wc.on('did-create-window', child => wire(child.webContents, id));
  wc.on('will-navigate', (event) => {
    if (isMeta(event.url) && parse(event.url).hostname !== 'l.instagram.com') return;
    event.preventDefault();
    openOutside(event.url);
  });
}

function layout() {
  const [width, height] = mainWindow.getContentSize();
  bar.setBounds({ x: 0, y: 0, width, height: BAR });
  for (const { view } of views.values()) view.setBounds({ x: 0, y: BAR, width, height: Math.max(0, height - BAR) });
}

function refresh(editing = null) {
  if (!bar || bar.webContents.isDestroyed()) return;
  app.setBadgeCount([...views.values()].reduce((sum, v) => sum + v.unread, 0));
  bar.webContents.send('accounts', {
    active: settings.active, editing,
    accounts: settings.accounts.map(a => ({ ...a, unread: views.get(a.id)?.unread || 0 }))
  });
}

function createView(id) {
  setupSession(id);
  const view = new WebContentsView({ webPreferences: webPreferences(id) });
  const entry = { view, unread: 0, lastPageNotification: 0 };
  views.set(id, entry);
  view.setBackgroundColor('#000000');
  view.setVisible(id === settings.active);
  mainWindow.contentView.addChildView(view);
  const wc = view.webContents;
  wire(wc, id);
  wc.on('did-finish-load', () => wc.setZoomLevel(settings.zoom));
  wc.on('did-fail-load', (_e, code, _desc, url, isMainFrame) => {
    if (isMainFrame && code !== -3 && url.startsWith('https:')) wc.loadFile('offline.html');
  });
  wc.on('render-process-gone', () => setTimeout(() => !quitting && wc.reload(), 1000));
  wc.on('page-title-updated', (_e, title) => {
    const match = /^\((\d+)\+?\)/.exec(title);
    const unread = match ? Number(match[1]) : 0;
    // Zapas: jeśli strona sama nie wysłała powiadomienia, pokaż ogólne.
    if (unread > entry.unread) {
      setTimeout(() => {
        if (Date.now() - entry.lastPageNotification > 5000) notify(id, 'Instagram', 'Masz nową wiadomość');
      }, 2000);
    }
    entry.unread = unread;
    refresh();
  });
  return entry;
}

function select(id) {
  if (!views.has(id)) return;
  save({ active: id });
  for (const [key, { view }] of views) view.setVisible(key === id);
  mainWindow.contentView.addChildView(views.get(id).view); // aktywne konto zawsze na wierzchu
  layout();
  mainWindow.setTitle(`Instagram — ${account(id).name}`);
  current().focus();
  refresh();
}

function addAccount() {
  const id = `k${Date.now().toString(36)}`;
  save({ accounts: [...settings.accounts, { id, name: `Konto ${settings.accounts.length + 1}` }] });
  createView(id).view.webContents.loadURL(INBOX);
  layout();
  buildMenu();
  select(id);
}

function rename(id, name) {
  const clean = String(name).trim().slice(0, 24);
  if (clean && account(id)) {
    save({ accounts: settings.accounts.map(a => a.id === id ? { id, name: clean } : a) });
    buildMenu();
    mainWindow.setTitle(`Instagram — ${account(settings.active).name}`);
  }
  refresh();
}

async function removeAccount(id) {
  if (settings.accounts.length < 2) return;
  const { response } = await dialog.showMessageBox(mainWindow, {
    type: 'warning', buttons: ['Anuluj', 'Usuń'], defaultId: 0, cancelId: 0,
    message: `Usunąć „${account(id).name}” z aplikacji?`,
    detail: 'Wylogujesz to konto w tej aplikacji. Samo konto na Instagramie zostaje.'
  });
  if (response !== 1) return;
  const { view } = views.get(id);
  mainWindow.contentView.removeChildView(view);
  view.webContents.close();
  views.delete(id);
  await session.fromPartition(partition(id)).clearStorageData();
  save({ accounts: settings.accounts.filter(a => a.id !== id) });
  buildMenu();
  select(settings.active === id ? settings.accounts[0].id : settings.active);
}

// Dyskretna lista kont pod nazwą na górnej belce.
function accountMenu() {
  const id = settings.active;
  Menu.buildFromTemplate([
    ...settings.accounts.map((a, i) => {
      const unread = views.get(a.id)?.unread;
      return { label: unread ? `${a.name}  (${unread})` : a.name, type: 'checkbox', checked: a.id === id, accelerator: i < 9 ? `Cmd+${i + 1}` : undefined, click: () => select(a.id) };
    }),
    { type: 'separator' },
    { label: 'Zmień nazwę tego konta', click: () => { bar.webContents.focus(); refresh(id); } },
    { label: 'Dodaj konto', click: addAccount },
    { label: 'Usuń to konto z aplikacji…', click: () => removeAccount(id) }
  ]).popup({ window: mainWindow });
}

function createWindow() {
  mainWindow = new BaseWindow({
    width: 1280, height: 820, ...(settings.bounds || {}),
    minWidth: 520, minHeight: 560,
    show: false, title: 'Instagram', backgroundColor: '#000000',
    titleBarStyle: 'hiddenInset',
    alwaysOnTop: settings.alwaysOnTop
  });
  bar = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'bar-preload.js'), contextIsolation: true, sandbox: true } });
  mainWindow.contentView.addChildView(bar);
  bar.webContents.loadFile('bar.html');
  bar.webContents.on('did-finish-load', () => refresh());
  mainWindow.on('resize', layout);
  mainWindow.on('focus', () => current().focus());
  mainWindow.on('close', event => {
    save({ bounds: mainWindow.getBounds() });
    // Czerwony przycisk tylko chowa okno, żeby wiadomości i rozmowy nadal przychodziły.
    if (!quitting) {
      event.preventDefault();
      if (mainWindow.isFullScreen()) {
        mainWindow.once('leave-full-screen', () => mainWindow.hide());
        mainWindow.setFullScreen(false);
      } else mainWindow.hide();
      unlocked = false;
    }
  });
  settings.accounts.forEach(({ id }) => createView(id));
  if (!views.has(settings.active)) save({ active: settings.accounts[0].id });
  layout();
  select(settings.active);
  loadAll();
}

// Aktywne konto od razu, pozostałe dopiero po nim i po kolei, żeby nie zapchać łącza.
async function loadAll() {
  const order = [settings.active, ...settings.accounts.map(a => a.id).filter(id => id !== settings.active)];
  for (const id of order) {
    const wc = views.get(id)?.view.webContents;
    if (!wc) continue;
    await Promise.race([wc.loadURL(INBOX).catch(() => {}), new Promise(done => setTimeout(done, 15000))]);
  }
}

async function showMain() {
  if (!mainWindow) return;
  if (settings.touchID && !unlocked && systemPreferences.canPromptTouchID()) {
    try { await systemPreferences.promptTouchID('otworzyć Instagram'); } catch { return; }
  }
  unlocked = true;
  mainWindow.show();
  mainWindow.focus();
  select(settings.active);
}

function notify(id, title, body) {
  if (!settings.notifications || !Notification.isSupported() || !account(id)) return;
  if (mainWindow?.isFocused() && id === settings.active) return;
  const hide = settings.privatePreview || settings.touchID;
  const name = account(id).name;
  const note = new Notification({
    title: hide ? name : `${name}: ${title || 'Instagram'}`,
    body: hide ? 'Masz nowe powiadomienie' : body,
    sound: 'Glass'
  });
  note.on('click', () => showMain().then(() => unlocked && select(id)));
  note.show();
}

ipcMain.on('ig:notify', (event, data) => {
  if (!isMeta(event.senderFrame?.url)) return;
  const found = [...views].find(([id]) => event.sender.session === session.fromPartition(partition(id)));
  if (!found) return;
  found[1].lastPageNotification = Date.now();
  notify(found[0], data.title, data.body);
});

const fromBar = event => event.sender === bar?.webContents;
ipcMain.on('ui:menu', e => fromBar(e) && accountMenu());
ipcMain.on('ui:rename', (e, id, name) => fromBar(e) && rename(id, name));

function go(route) {
  showMain().then(() => unlocked && current().loadURL(HOME + route));
}
function zoom(level) {
  save({ zoom: level });
  for (const { view } of views.values()) view.webContents.setZoomLevel(level);
}
function setTheme(theme) {
  save({ theme });
  nativeTheme.themeSource = theme;
}

function buildMenu() {
  const toggle = (label, key, after) => ({ label, type: 'checkbox', checked: settings[key], click: item => { save({ [key]: item.checked }); after?.(item.checked); } });
  const theme = (label, value) => ({ label, type: 'radio', checked: settings.theme === value, click: () => setTheme(value) });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Instagram', submenu: [
      { label: 'O aplikacji', role: 'about' },
      { type: 'separator' },
      toggle('Powiadomienia', 'notifications'),
      toggle('Ukrywaj treść powiadomień', 'privatePreview'),
      { label: 'Wyślij testowe powiadomienie', click: () => new Notification({ title: 'Instagram', body: 'Powiadomienia działają.', sound: 'Glass' }).show() },
      toggle('Blokada Touch ID', 'touchID'),
      { label: 'Uruchamiaj po zalogowaniu do Maca', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: item => app.setLoginItemSettings({ openAtLogin: item.checked }) },
      { type: 'separator' },
      { label: 'Ukryj Instagram', role: 'hide' },
      { label: 'Zakończ', role: 'quit' }
    ] },
    { label: 'Edycja', submenu: [
      { label: 'Cofnij', role: 'undo' }, { label: 'Ponów', role: 'redo' }, { type: 'separator' },
      { label: 'Wytnij', role: 'cut' }, { label: 'Kopiuj', role: 'copy' }, { label: 'Wklej', role: 'paste' }, { label: 'Zaznacz wszystko', role: 'selectAll' }
    ] },
    { label: 'Konta', submenu: [
      ...settings.accounts.map((a, i) => ({ label: a.name, accelerator: i < 9 ? `Cmd+${i + 1}` : undefined, click: () => showMain().then(() => unlocked && select(a.id)) })),
      { type: 'separator' },
      { label: 'Dodaj konto', click: addAccount },
      { label: 'Zmień nazwę tego konta', click: () => { bar.webContents.focus(); refresh(settings.active); } }
    ] },
    { label: 'Przejdź', submenu: [
      { label: 'Wiadomości', accelerator: 'Cmd+Shift+M', click: () => go('direct/inbox/') },
      { label: 'Strona główna', accelerator: 'Cmd+Shift+H', click: () => go('') },
      { label: 'Reels', accelerator: 'Cmd+Shift+R', click: () => go('reels/') },
      { label: 'Eksploruj', accelerator: 'Cmd+Shift+E', click: () => go('explore/') },
      { type: 'separator' },
      { label: 'Wstecz', accelerator: 'Cmd+[', click: () => current().navigationHistory.goBack() },
      { label: 'Dalej', accelerator: 'Cmd+]', click: () => current().navigationHistory.goForward() },
      { label: 'Odśwież', accelerator: 'Cmd+R', click: () => current().reload() }
    ] },
    { label: 'Widok', submenu: [
      theme('Ciemny', 'dark'), theme('Jasny', 'light'), theme('Jak w systemie', 'system'),
      { type: 'separator' },
      { label: 'Powiększ', accelerator: 'Cmd+Plus', click: () => zoom(Math.min(settings.zoom + 0.5, 3)) },
      { label: 'Pomniejsz', accelerator: 'Cmd+-', click: () => zoom(Math.max(settings.zoom - 0.5, -2)) },
      { label: 'Rozmiar domyślny', accelerator: 'Cmd+0', click: () => zoom(0) },
      { type: 'separator' },
      toggle('Zawsze na wierzchu', 'alwaysOnTop', on => mainWindow.setAlwaysOnTop(on)),
      { label: 'Pełny ekran', role: 'togglefullscreen' }
    ] },
    { label: 'Okno', role: 'window', submenu: [
      { label: 'Minimalizuj', role: 'minimize' },
      { label: 'Zamknij okno', role: 'close' },
      { label: 'Pokaż Instagram', accelerator: 'Cmd+Shift+I', click: showMain }
    ] }
  ]));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showMain);
  app.on('activate', showMain);
  app.on('before-quit', () => { quitting = true; });
  app.whenReady().then(() => {
    loadSettings();
    nativeTheme.themeSource = settings.theme;
    buildMenu();
    createWindow();
    showMain();
  });
}
