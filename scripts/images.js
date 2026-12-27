// Renderuje ilustracje do docs/ (wyłącznie dane przykładowe).
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const icon = `data:image/png;base64,${fs.readFileSync(path.join(root, 'assets', 'icon.png')).toString('base64')}`;

const css = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:-apple-system,sans-serif;color:#fff;overflow:hidden;
background:radial-gradient(900px 600px at 12% 0%,#4b2bb8 0,transparent 60%),radial-gradient(800px 600px at 95% 100%,#b8336f 0,transparent 60%),#0a0814}
.win{position:absolute;width:1120px;height:700px;border-radius:18px;background:#000;border:1px solid #ffffff22;box-shadow:0 40px 100px #000b;overflow:hidden}
.bar{height:42px;display:flex;align-items:center;padding:0 16px;gap:8px;border-bottom:1px solid #1d1d22}
.bar i{width:12px;height:12px;border-radius:50%;background:#ff5f57}.bar i:nth-child(2){background:#febc2e}.bar i:nth-child(3){background:#28c840}
.acc{margin-left:auto;font-size:13px;color:#b9b9c2;display:flex;align-items:center;gap:7px;padding:5px 10px;border-radius:8px;background:#17171d}
.dot{width:7px;height:7px;border-radius:50%;background:#ff3040}
.body{display:flex;height:658px}.list{width:340px;border-right:1px solid #222;padding:14px}
.list h3{font-size:19px;padding:4px 8px 14px}.row{display:flex;gap:12px;padding:10px 8px;border-radius:12px;align-items:center}
.row.on{background:#1a1a20}.av{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-weight:700;flex:none}
.row b{display:block;font-size:14px}.row span{font-size:13px;color:#8e8e96}
.chat{flex:1;display:flex;flex-direction:column}.head{height:68px;border-bottom:1px solid #222;display:flex;align-items:center;gap:12px;padding:0 20px}
.head .av{width:40px;height:40px}.call{margin-left:auto;display:flex;gap:10px}.call em{font-style:normal;font-size:13px;padding:8px 14px;border-radius:10px;background:#1a1a20}
.msgs{flex:1;padding:24px;display:flex;flex-direction:column;gap:10px;justify-content:flex-end}
.m{padding:11px 16px;border-radius:20px;background:#24242b;font-size:14px;max-width:420px;align-self:flex-start}.m.me{align-self:flex-end;background:#6d3bea}
.input{margin:0 20px 20px;border:1px solid #2c2c33;border-radius:24px;padding:13px 18px;color:#777;font-size:14px}
.menu{position:absolute;right:14px;top:40px;width:250px;background:#232329f5;border:1px solid #ffffff26;border-radius:12px;padding:6px;box-shadow:0 20px 50px #000a;font-size:13px}
.menu div{display:flex;padding:7px 10px;border-radius:7px}.menu div.sel{background:#6d3bea}.menu div span{margin-left:auto;color:#bbb}.menu hr{border:0;border-top:1px solid #ffffff1c;margin:5px 8px}
.label{position:absolute;right:22px;bottom:14px;font-size:13px;color:#ffffff80}`;

const rows = [['AK', '#e8704a', 'Ania Przykładowa', 'Do zobaczenia o 18!'], ['BD', '#2f8f7a', 'Bartek Demo', 'Wysłał(a) zdjęcie'], ['ST', '#8a3ab9', 'Studio Testowe', 'Dzięki, mamy pliki'], ['OL', '#4f5bd5', 'Ola Wzorcowa', 'Zadzwonisz jutro?'], ['KM', '#b83b5e', 'Kuba Makieta', 'Super 👍']];
const win = (x, y, menu, scale = 1) => `<div class="win" style="left:${x}px;top:${y}px;transform:scale(${scale});transform-origin:top left">
<div class="bar"><i></i><i></i><i></i><div class="acc"><b class="dot"></b>Firma PL ▾</div></div>
<div class="body"><div class="list"><h3>Wiadomości</h3>${rows.map((r, i) => `<div class="row ${i ? '' : 'on'}"><div class="av" style="background:${r[1]}">${r[0]}</div><div><b>${r[2]}</b><span>${r[3]}</span></div></div>`).join('')}</div>
<div class="chat"><div class="head"><div class="av" style="background:#e8704a">AK</div><b>Ania Przykładowa</b><div class="call"><em>📞 Zadzwoń</em><em>🎥 Wideo</em></div></div>
<div class="msgs"><div class="m">Cześć! Masz chwilę na rozmowę?</div><div class="m me">Jasne, piszę z MacBooka 💻</div><div class="m">Wygodnie tak?</div><div class="m me">Bez sięgania po telefon.</div><div class="m">Do zobaczenia o 18!</div></div>
<div class="input">Napisz wiadomość…</div></div></div>
${menu ? `<div class="menu"><div>Prywatne<span>⌘1</span></div><div class="sel">✓ Firma PL<span>⌘2</span></div><div>Firma EN (3)<span>⌘3</span></div><hr><div>Zmień nazwę tego konta</div><div>Dodaj konto</div><div>Usuń to konto z aplikacji…</div></div>` : ''}</div>`;
const note = '<div class="label">Ilustracja · dane przykładowe</div>';

const pages = {
  banner: [1600, 720, `<div style="position:absolute;left:80px;top:150px;width:620px"><img src="${icon}" width="170" style="margin-left:-18px">
<h1 style="font-size:58px;line-height:1.08;margin:18px 0">Instagram<br>Mac Free App</h1><p style="font-size:24px;line-height:1.45;color:#d6d0ee">Wiele kont, wiadomości i rozmowy<br>we własnym oknie na MacBooku.</p></div>${win(720, 120, true, .78)}${note}`],
  app: [1280, 860, `${win(80, 70, false)}${note}`],
  accounts: [1280, 860, `${win(80, 70, true)}${note}`]
};

app.whenReady().then(async () => {
  for (const [name, [width, height, html]] of Object.entries(pages)) {
    const w = new BrowserWindow({ width, height, useContentSize: true, show: false, frame: false, enableLargerThanScreen: true, webPreferences: { offscreen: { deviceScaleFactor: 1 } } });
    const file = path.join(app.getPath('temp'), `ig-${name}.html`);
    fs.writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}body{width:${width}px;height:${height}px}</style>${html}`);
    await w.loadFile(file);
    await new Promise(r => setTimeout(r, 1200));
    const image = await w.webContents.capturePage();
    fs.writeFileSync(path.join(root, 'docs', `${name}.jpg`), image.toJPEG(90));
    console.log(name, JSON.stringify(image.getSize()));
  }
  app.quit();
});
