// Rysuje własną ikonę projektu (dymek czatu i kropki kont) do assets/icon.png.
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<defs><linearGradient id="g" x1="0" y1="1" x2="1" y2="0">
<stop offset="0" stop-color="#2b1a7a"/><stop offset=".55" stop-color="#6d3bea"/><stop offset="1" stop-color="#ff5c8a"/></linearGradient></defs>
<rect x="100" y="100" width="824" height="824" rx="186" fill="url(#g)"/>
<path fill="#fff" d="M512 250c-160 0-276 98-276 226 0 66 31 124 84 165v92l92-50c31 10 64 15 100 15 160 0 276-98 276-222S672 250 512 250z"/>
<g fill="url(#g)"><circle cx="402" cy="474" r="34"/><circle cx="512" cy="474" r="34"/><circle cx="622" cy="474" r="34"/></g>
<g fill="#fff"><circle cx="442" cy="820" r="24"/><circle cx="512" cy="820" r="24" opacity=".55"/><circle cx="582" cy="820" r="24" opacity=".55"/></g>
</svg>`;

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false });
  await win.loadURL('about:blank');
  const data = await win.webContents.executeJavaScript(`new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(img, 0, 0); ok(c.toDataURL('image/png')); };
    img.onerror = no;
    img.src = 'data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}';
  })`);
  fs.writeFileSync(path.join(__dirname, '..', 'assets', 'icon.png'), Buffer.from(data.split(',')[1], 'base64'));
  app.quit();
});
