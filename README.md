<p align="center">
  <img src="docs/banner.jpg" width="100%" alt="Instagram Mac Free App: ciemne okno z czatem i listą kont (ilustracja)">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/macOS-13%2B-2563EB?style=for-the-badge&logo=apple&logoColor=white" alt="macOS 13 or later">
  <img src="https://img.shields.io/badge/Apple%20%2B%20Intel-universal-7C3AED?style=for-the-badge" alt="Universal: Apple silicon and Intel">
  <img src="https://img.shields.io/badge/Electron-45-47848F?style=for-the-badge&logo=electron&logoColor=white" alt="Electron 45">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://github.com/jsenko24/instagram-mac-free-app/releases/latest/download/Instagram-Mac-Free-App.dmg"><img src="https://img.shields.io/badge/%E2%AC%87%20%20Pobierz%20na%20Maca%20%2F%20Download-.dmg-DB2777?style=for-the-badge&labelColor=6D28D9" height="44" alt="Download for Mac (.dmg)"></a>
</p>

<p align="center">
  <b><a href="https://jsenko24.github.io/instagram-mac-free-app/">🌐 Strona / Website</a></b> &nbsp;·&nbsp; <b><a href="#polski">🇵🇱 Polski</a></b> &nbsp;·&nbsp; <b><a href="#english">🇬🇧 English</a></b>
</p>

> [!IMPORTANT]
> **Nieoficjalny projekt.** Nie jest związany z firmą Meta ani przez nią wspierany. „Instagram” to znak towarowy firmy Meta. Aplikacja pokazuje stronę instagram.com, a Ty logujesz się własnym kontem.
>
> **Unofficial project.** Not affiliated with or endorsed by Meta. "Instagram" is a trademark of Meta. The app displays instagram.com and you sign in with your own account.

<h2 id="polski">🇵🇱 Polski</h2>

Instagram we własnym oknie na Macu, z kilkoma kontami zalogowanymi jednocześnie.

| | |
|---|---|
| <img src="docs/app.jpg" alt="Okno z czatem (ilustracja)"> | <img src="docs/accounts.jpg" alt="Lista kont rozwinięta w rogu okna (ilustracja)"> |

*Obrazki to ilustracje z przykładowymi danymi. Wnętrze okna w aplikacji to aktualna strona Instagrama.*

### ✨ Co umie

- **Wiele kont naraz.** Każde ma osobną sesję. Przełączasz je nazwą w rogu okna albo <kbd>⌘</kbd><kbd>1</kbd>–<kbd>9</kbd>. Czerwona kropka pokazuje, że coś czeka na innym koncie.
- **Wiadomości i rozmowy** tak, jak daje je instagram.com. Okno rozmowy otwiera się osobno.
- **Powiadomienia macOS** i liczba nieprzeczytanych na ikonie.
- **Blokada Touch ID**, ukrywanie treści powiadomień, ciemny i jasny wygląd.
- **Działa w tle** po zamknięciu okna czerwonym przyciskiem.

> **Pierwsze wydanie.** Sprawdzone: uruchamianie, ekran logowania, przełączanie i zmiana nazw kont, chowanie okna. **Jeszcze nie przetestowane na zalogowanych kontach:** wiadomości, rozmowy, kamera i powiadomienia. Zgłoszenia mile widziane w [Issues](../../issues).

### 📦 Instalacja

1. Pobierz plik `.dmg`, otwórz go i przeciągnij aplikację do **Programów**.
2. Uruchom ją. macOS ją zatrzyma, bo nie ma płatnego certyfikatu Apple. Kliknij **Gotowe**.
3. Wejdź w **Ustawienia systemowe → Prywatność i ochrona** i kliknij **Otwórz mimo to**.

### ⌨️ Skróty

| Klawisze | Działanie |
|---|---|
| <kbd>⌘</kbd><kbd>1</kbd>–<kbd>9</kbd> | Konto 1–9 |
| <kbd>⇧</kbd><kbd>⌘</kbd><kbd>M</kbd> | Wiadomości |
| <kbd>⇧</kbd><kbd>⌘</kbd><kbd>H</kbd> | Strona główna |
| <kbd>⇧</kbd><kbd>⌘</kbd><kbd>R</kbd> | Reels |
| <kbd>⌘</kbd><kbd>R</kbd> | Odśwież |

### 🔒 Prywatność

- Hasło wpisujesz na stronie Instagrama. Aplikacja go nie odczytuje.
- Nie ma własnego serwera, statystyk ani reklam. Meta zbiera to samo, co w przeglądarce.
- Ze strony bierze tytuł karty (liczba nieprzeczytanych) i treść powiadomień, żeby pokazać je na Macu.
- Sesje i ustawienia zostają w `~/Library/Application Support/Instagram`.
- Kamera, mikrofon i powiadomienia są dostępne tylko dla stron Instagrama i Facebooka.
- Aplikacja przedstawia się stronie jako przeglądarka Chrome.
- Instalator buduje GitHub z tego kodu ([`release.yml`](.github/workflows/release.yml)). Sprawdzisz to: `gh attestation verify Instagram-Mac-Free-App.dmg --repo jsenko24/instagram-mac-free-app`

### 🛠 Zbuduj samodzielnie

Potrzebujesz [Node.js](https://nodejs.org) 22.12 lub nowszego.

```sh
git clone https://github.com/jsenko24/instagram-mac-free-app.git
cd instagram-mac-free-app
npm ci
npm test
npm run build
```

<h2 id="english">🇬🇧 English</h2>

Instagram in its own Mac window, with several accounts signed in at once. The interface is in Polish.

- **Multiple accounts**, each with a separate session. Switch from the corner menu or with <kbd>⌘</kbd><kbd>1</kbd>–<kbd>9</kbd>.
- **Messages and calls** as provided by instagram.com; call windows open separately.
- **macOS notifications**, unread badge, Touch ID lock, dark and light themes, runs in the background.

**First release:** launch, login screen and account switching are tested. Messages, calls, camera and notifications are **not yet tested with signed-in accounts**.

**Install:** open the .dmg, drag the app to Applications. macOS blocks the first launch because the app has no paid Apple certificate. Go to **System Settings → Privacy & Security** and click **Open Anyway**.

**Privacy:** you sign in on Instagram's own page. No server, analytics or ads. Sessions stay on your Mac.

## License

[MIT](LICENSE)
