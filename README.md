# LajtELka – Jazdy doszkalające — strona internetowa

Strona-wizytówka z systemem rezerwacji terminów online dla jednoosobowej działalności
instruktora nauki jazdy (jazdy doszkalające, Warszawa Wawer).

## Wersja na Cloudflare Pages (aktualna)

Działająca strona to `static/` (HTML/CSS/JS) + `functions/` (API jako Pages
Functions) + baza D1 (`migrations/`). Folder `server/` poniżej to starsza,
osobna wersja na Node.js — nieużywana.

Jak to działa:

1. Kursant rezerwuje w grafiku w 4 krokach, jak w Calendesku (`static/js/grafik.js`):
   miejsce spotkania → długość jazdy → termin (kalendarz miesiąca + godziny
   dnia) → podsumowanie z formularzem (imię i nazwisko, telefon, e-mail).
   Termin od razu pokazuje się jako „wstępna rezerwacja”. Gdy konta kursantów
   są włączone (domyślnie wszędzie; awaryjnie wyłącza je `KONTA_WLACZONE=nie`), grafik
   i rezerwacja wymagają zalogowania (API odpowiada 401), a gość widzi
   rozmyty grafik z zaproszeniem do logowania.
2. Instruktor dostaje e-mail, kursant — e-mail „rezerwacja wstępna przyjęta”
   z linkiem do strony `/potwierdzenie?t=…` i przyciskiem „Zadatek wysłany”.
3. W panelu `/admin` instruktor potwierdza albo odrzuca rezerwację, zaznacza
   otrzymany zadatek i edytuje grafik (klik w godzinę = otwórz/zamknij).

### Konfiguracja w panelu Cloudflare (raz)

Pages → projekt → **Settings → Variables and Secrets** (typ **Secret**):

| Zmienna | Co to jest |
|---|---|
| `ADMIN_HASLO` | hasło do panelu `/admin` (długie, np. 4–5 losowych słów) |
| `BREVO_API_KEY` | klucz API z Brevo — bez niego maile się nie wysyłają |
| `EMAIL_INSTRUKTORA` | opcjonalnie; domyślnie `MichaelRabti@gmail.com` |
| `SMS_WLACZONE` | `tak` = SMS-y z przypomnieniem naprawdę wychodzą (płatne); inaczej tylko w logu |
| `SMS_LIMIT_DZIENNY` | opcjonalnie; bezpiecznik kosztów, domyślnie 40 SMS-ów na dobę |
| `SMS_TYLKO_NUMERY` | tylko na teście: SMS-y wyłącznie na te numery (np. `48690360164`) |

Pages → projekt → **Settings → Bindings → D1 database**: nazwa zmiennej
`DB`, baza `jazdy-doszkalajace-db`. Bazę tworzy się raz i wgrywa do niej
migracje po kolei:

```powershell
npx wrangler d1 create jazdy-doszkalajace-db
npx wrangler d1 execute jazdy-doszkalajace-db --remote --file migrations/0001_init.sql
# ... i tak samo 0002 → 0010, po kolei
```

**Brevo (e-maile):** załóż darmowe konto na brevo.com → *Senders, Domains &
Dedicated IPs → Senders* → dodaj i potwierdź `MichaelRabti@gmail.com` →
*SMTP & API → API Keys* → wygeneruj klucz i wklej go jako `BREVO_API_KEY`.
Limit darmowy: 300 maili dziennie. Bez własnej domeny część maili może
trafiać do spamu — kursant dostaje w formularzu podpowiedź, żeby tam zajrzał.

### Środowisko testowe

Każda gałąź inna niż `master` publikuje się pod adresem
`https://<gałąź>.jazdy-doszkalajace.pages.dev` — np. gałąź `test` →
`test.jazdy-doszkalajace.pages.dev`. Przekierowanie na lajtelka.pl tych adresów
nie obejmuje. W panelu Pages środowisko **Preview** ma osobną bazę
`jazdy-doszkalajace-db-test` (bez danych klientów) i osobne zmienne.
Plan zmian i decyzje: `docs/plan-konta-sms-grafik.md`.

### Kalendarz w panelu

Zakładka **Kalendarz** (domyślna) wygląda jak panel Calendesk: widok dnia,
tygodnia i miesiąca, jazdy jako bloki na osi godzin, czas poza godzinami pracy
przyciemniony, czerwona linia „teraz”. Na telefonie otwiera się widok dnia.

- **Klik w jazdę** → szczegóły (Zadzwoń / SMS / WhatsApp) i te same akcje co
  na liście: potwierdź, odrzuć, zadatek, zmiana godziny/miejsca, notatka, odwołaj.
- **Klik w puste miejsce** albo „+ Dodaj rezerwację” → okno „Nowa rezerwacja”
  (usługa, kursant z podpowiedziami z wcześniejszych rezerwacji, miejsce, status,
  koniec ręcznie, „nie wysyłaj powiadomień”) z zakładką **Blokada kalendarza**.
- **Blokada** (tabela `blokady`, migracja 0010) znika z grafiku kursantów i nie
  da się jej zarezerwować — pilnuje tego także sam zapis rezerwacji. Opis widzi
  tylko instruktor. „Cały dzień” zamyka dzień (tabela `wyjatki`).
- **Przeciąganie** jazdy albo blokady na inną godzinę lub dzień (na telefonie:
  przytrzymaj blok, potem przesuń). Kursant nie dostaje wiadomości o zmianie.

Logika: `static/js/kalendarz.js`, `functions/api/admin/kalendarz.js`,
`lib/blokady.js`, `lib/kursanci.js`. Panel ma ciemny motyw (`static/css/admin.css`).

### Przypomnienia (e-mail + SMS)

Worker `przypomnienia/` co 10 minut wysyła przypomnienia o potwierdzonych
jazdach — ok. **26 h przed jazdą**, nigdy między 22:00 a 6:00 (wtedy wcześniej,
o 21:30 poprzedniego wieczoru). Logika: `lib/przypomnienia.js`. Panel wysyła
przypomnienie od razu, gdy jazdę potwierdzisz później niż 26 h przed nią.

Worker **nie** publikuje się z gita — po zmianie w `lib/` wdróż go ręcznie:

```powershell
cd przypomnienia
npx wrangler deploy                      # produkcja
npx wrangler secret put BREVO_API_KEY    # raz — bez klucza nic nie wychodzi
npx wrangler deploy --env test           # wersja testowa (baza testowa)
```

**Gdzie co ustawić** — Worker i strona mają **osobne** ustawienia; klucz
ze strony do Workera nie trafia:

| Miejsce | Co | Jak |
|---|---|---|
| Worker produkcyjny | `SMS_WLACZONE`, `SMS_LIMIT_DZIENNY` | `przypomnienia/wrangler.jsonc` → `vars`, potem `npx wrangler deploy` |
| Worker produkcyjny | `BREVO_API_KEY` | `npx wrangler secret put BREVO_API_KEY` |
| Worker testowy | j.w. + `SMS_TYLKO_NUMERY` | `wrangler.jsonc` → `env.test.vars`; klucz: `npx wrangler secret put BREVO_API_KEY --env test` |
| Strona — Production | `BREVO_API_KEY`, `SMS_WLACZONE` (opcj. `SMS_LIMIT_DZIENNY`) | panel Pages → Settings → Variables and Secrets |
| Strona — Preview | `BREVO_API_KEY`, `SMS_WLACZONE`, **`SMS_TYLKO_NUMERY`** (obowiązkowo) | j.w., przełącznik środowiska na **Preview** |

Automat (Worker) wysyła przypomnienia ok. 26 h przed jazdą; strona (Pages)
wysyła je tylko po kliknięciu w panelu (potwierdzenie, dodanie, zmiana,
przycisk „Wyślij przypomnienia teraz”). SMS-y wychodzą tylko tam, gdzie
`SMS_WLACZONE=tak`.

Nieudana wysyłka: automat próbuje do 5 razy w odstępach 10/30/60/120 min,
potem się poddaje (w panelu czerwony znaczek). Przycisk „Wyślij przypomnienia
teraz” ponawia ręcznie, np. po doładowaniu kredytów SMS.

**SMS w Brevo:** kredyty: menu konta → *My Plan* → *SMS & WhatsApp messages*.
Nazwę nadawcy `LajtELka` trzeba zgłosić dla Polski: menu konta → *Settings* →
*Campaigns* → *SMS Sender ID* → *Request Sender ID*.

**Kolejność wdrożenia zmian w bazie:** najpierw migracja na bazę produkcyjną
(`npx wrangler d1 execute jazdy-doszkalajace-db --remote --file migrations/00XX_….sql`),
dopiero potem merge do `master` i `wrangler deploy` Workera — nowy kod czyta
nowe kolumny i bez migracji panel przestałby działać.

### Wygląd strony głównej

Czysty HTML, CSS i JavaScript, bez bibliotek:

- `static/css/glowna.css` — strona główna, `static/css/style.css` — część wspólna wszystkich stron.
- `static/css/konto.css` — konto kursanta (`/konto`) i strona rezerwacji (`/potwierdzenie`). U góry ten sam zachód słońca, a elka jest tym bliżej celu, im bliżej jazdy.
- `static/js/scena.js` — nagłówek: droga zza kierownicy o zachodzie słońca, a na telefonie i tablecie także zdjęcia, które przechodzą jedno w drugie.
- `static/js/pasek-auto.js` — przesuwane paski: galeria płynie, a w opiniach co chwilę podjeżdża następna karta (jak często, mówi `--postoj` przy `#opinie` w `glowna.css`).
- `static/js/podglad.js` — podgląd zdjęć i filmów na cały ekran; film rusza bez dźwięku.
- `static/js/main.js` — menu, liczniki cen, konwój w „O mnie”, auto w górnej belce.

**Nagłówek ma dwa układy.** Telefon, tablet trzymany pionowo i wąskie okno: tłem są zdjęcia, a tekst leży na nich.
Monitor i urządzenie trzymane poziomo: cały nagłówek wypełnia animacja, bez zdjęć (przeglądarka ich nie pobiera).
Warunek jest w `glowna.css`, w `<source>` pierwszego zdjęcia i, odwrócony, w `preload` w `index.html`.

**Nowe zdjęcie w tle nagłówka:** dopisz `<img>` w `<template id="hero-zdjecia">` w `static/index.html`.
W `style` podaj ramkę, w której mieszczą się obie twarze (ułamki szerokości i wysokości zdjęcia):
`--x0` lewa krawędź, `--x1` prawa, `--y0` czubek głowy, `--y1` broda. Strona sama dobiera powiększenie,
więc twarze są zawsze całe. Dodatkowo: `--j` rozjaśnia ciemne zdjęcie (1 = bez zmian), a `--a` to wysokość
podzielona przez szerokość (domyślnie 1.3334, czyli pionowe 3:4). Pierwsze zdjęcie po wejściu na stronę jest
wpisane osobno: `<div class="hero-foto">` i `preload` w `<head>`.
Jak mocno widać zdjęcia, ustawia jedna liczba: `--moc` w `.hero-foto` (`glowna.css`, od 0 do 1).
Jak wysoko zaczyna się tekst, który leży na zdjęciach, mówi `--pod` w `.hero`.

**Licznik cen** czyta kwoty z cennika i schodzi do nich w dwóch krokach: co 10 zł, a od 1000 zł (pakiet) co 100 zł.

Po zmianie w `index.html` albo w tłumaczeniach uruchom `node narzedzia/generuj-en.mjs`.
Po zmianie CSS lub JS podbij numer `?v=` we wszystkich plikach `static/*.html`.

### Testy automatyczne

```powershell
node --test "testy/*.test.mjs"
```

Testują przypomnienia (czas polski i zmiana czasu, cisza nocna, długość SMS-a,
brak podwójnej wysyłki, odstępy między próbami) na bazie SQLite w pamięci
z wszystkimi migracjami — bez Cloudflare i bez prawdziwej wysyłki.

### Testy lokalne

```powershell
npx wrangler pages dev --port 8788 --local
```

Hasło do panelu lokalnie bierze się z pliku `.dev.vars` (jest w `.gitignore`):

```
ADMIN_HASLO=test-lokalny-123
```

Bez `BREVO_API_KEY` maile nie są wysyłane, tylko wypisywane w konsoli
serwera — tak da się sprawdzić ich treść bez konta w Brevo.

## Stack

- Frontend: czysty HTML/CSS/JS (bez frameworka, bez bundlera)
- Backend: Node.js + Express
- Baza danych: SQLite przez wbudowany moduł `node:sqlite` (plikowa, bez
  osobnego serwera, bez kompilacji natywnej — ważne na tym komputerze, bo nie
  ma tu Pythona/Visual Studio Build Tools potrzebnych do skompilowania
  popularnej alternatywy `better-sqlite3`)

**WYMAGANY Node.js 24+** — moduł `node:sqlite` nie istnieje w starszych
wersjach (Node 18 wywala się z błędem `No such built-in module: node:sqlite`).
Wersja jest wymuszona w dwóch miejscach, bo różne systemy hostingowe czytają
różne źródła: `engines.node` w `server/package.json` oraz plik `server/.nvmrc`.

## Jak uruchomić (Etap 1)

```powershell
cd server
npm install
npm run migrate              # tworzy/aktualizuje plik server/data/app.db
npm run set-admin-password   # tylko za pierwszym razem (albo żeby zmienić hasło) — zapisuje .env
npm start
```

Otwórz http://localhost:3000 w przeglądarce.

Do developmentu (serwer sam się restartuje po zapisaniu pliku) użyj:

```powershell
npm run dev
```

`npm run migrate` uruchamia skrypty z `server/src/db/migrations/` w kolejności
numerów — bezpiecznie odpalać wielokrotnie, już zastosowane migracje są
pomijane. Uruchom go ponownie po każdej nowej migracji, którą dodamy.

## Dwie wersje strony

Projekt zawiera dwie niezależne wersje:

| Folder | Co to jest | Gdzie działa |
|---|---|---|
| `server/` | **Pełna wersja** — Node.js + Express + SQLite, rezerwacje online, płatności, e-maile, panel admina | Railway (wymaga Node.js, bazy, zmiennych środowiskowych, wolumenu) |
| `static/` | **Wersja uproszczona** — sama wizytówka, czysty HTML/CSS/JS, bez backendu. Zamiast kalendarza rezerwacji ma sekcję "Umów jazdę" (telefon, e-mail, godziny pracy) | Dowolny darmowy hosting statyczny (Cloudflare Pages, Netlify, GitHub Pages) |

Wersje są całkowicie rozdzielne — zmiany w `static/` nie ruszają `server/` i odwrotnie.
Wersja pełna pozostaje gotowa do dokończenia (brakuje tylko podpięcia prawdziwej
bramki Autopay — patrz sekcja niżej).

## Struktura projektu

```
server/            — backend Express (API, baza danych, płatności, e-maile)
server/public/     — frontend serwowany statycznie przez Express
```

`public/` jest CELOWO wewnątrz `server/`, a nie obok — hosting typu Railway
z ustawionym "Root Directory: server" wdraża tylko zawartość tego jednego
folderu, więc wszystko, czego serwer potrzebuje, musi się w nim znaleźć.

## Wysyłka e-maili (Gmail)

E-maile (potwierdzenie dla klienta, powiadomienie dla admina) wysyłane są
przez Twoje konto Gmail. Potrzebne jest tzw. "hasło aplikacji" — NIE
zwykłe hasło do konta Google (Google nie pozwala logować się zwykłym
hasłem z zewnętrznych programów, to jest zamierzone zabezpieczenie).

**Jak wygenerować hasło aplikacji:**
1. Włącz weryfikację dwuetapową na koncie Google, jeśli jeszcze nie jest
   włączona: https://myaccount.google.com/security
2. Wejdź na https://myaccount.google.com/apppasswords
3. Utwórz nowe hasło aplikacji (nazwa może być dowolna, np. "Jazdy Doszkalające")
4. Google pokaże 16-znakowe hasło (np. `abcd efgh ijkl mnop`) — skopiuj je
   **bez spacji**

**Gdzie je wpisać:** otwórz (albo utwórz, jeśli nie istnieje) plik
`server/.env` i uzupełnij dwie linijki:
```
GMAIL_USER=twoj.adres@gmail.com
GMAIL_APP_PASSWORD=wklejone16znakowehaslo
```
Zapisz plik i zrestartuj serwer (`npm run dev`/`npm start` — jeśli już
działa w trybie `dev`, wystarczy zapisać jakikolwiek plik w `src/`, żeby
się zrestartował, albo zrestartować ręcznie, bo zmiana `.env` sama w sobie
nie jest wykrywana).

## Podłączenie prawdziwej płatności (Autopay)

Kod integracji z Autopay jest gotowy (`server/src/payments/AutopayProvider.js`),
oparty na ich publicznej dokumentacji (https://developers.autopay.pl/online/dokumentacja)
i przetestowany lokalnie na sfabrykowanych, ale poprawnie podpisanych danych —
NIE był jeszcze przetestowany z prawdziwym kontem.

**Żeby go włączyć:**
1. Załóż konto w Autopay i poczekaj na weryfikację (to zewnętrzny proces,
   nie mam na niego wpływu — może wymagać dokumentów dot. działalności
   nierejestrowanej).
2. W panelu Autopay (panel.autopay.pl, zakładka "Sklepy") znajdziesz
   **ID Serwisu (SID)** i **klucz hash** — to dwie wartości do `.env`:
   ```
   PAYMENT_PROVIDER=autopay
   AUTOPAY_SERVICE_ID=twoje_SID
   AUTOPAY_SHARED_KEY=twoj_klucz_hash
   AUTOPAY_ENV=test
   ```
3. W panelu Autopay skonfiguruj adres URL powiadomień (ITN) na:
   `https://TWOJA-DOMENA/api/payments/webhook/autopay` — **to wymaga
   działającej publicznej domeny (Etap 11)**, Autopay nie może wysłać
   powiadomienia na `localhost`. Do testów lokalnych przed Etapem 11
   potrzebne byłoby narzędzie typu ngrok (tunel do localhost) — dam znać,
   jeśli zechcesz to zrobić wcześniej.
4. Zrób jedną prawdziwą płatność testową w środowisku sandbox
   (`AUTOPAY_ENV=test`, bramka `testpay.autopay.eu`) i sprawdźmy razem,
   czy wszystko się zgadza, zanim przełączysz `AUTOPAY_ENV=production`.

## Zdjęcia w galerii

Prawdziwe zdjęcia kursantów w `server/public/img/galeria/` (Etap 1, uzupełnione później).
Dwa pliki ze źródłowego folderu świadomie pominięto: jedno z czytelnym
imieniem i nazwiskiem kursanta na arkuszu egzaminacyjnym (ryzyko RODO) i
jedno z nieprzyzwoitym gestem. `szkola-jazdy-wawer-nauka-kat-b.jpg` pokazuje
trzymaną kartkę z arkuszem egzaminu — w pełnej rozdzielczości może być
częściowo czytelna, do rozważenia czy zostawić.

## Status

- [x] Etap 0+1: szkielet serwera + statyczna strona główna (Hero, Oferta, Cennik,
      Galeria-placeholder, Grafik-placeholder, Kontakt)
- [x] Etap 2: schemat bazy danych (weekly_template, availability_exceptions,
      bookings, booking_hours) + własny skrypt migracyjny
- [x] Etap 3: API dostępności (GET /api/availability?start=YYYY-MM-DD&days=N)
- [x] Etap 4: panel admina (logowanie hasłem, szablon tygodniowy, kalendarz z szybkim
      klikaniem godzin w stylu Calendesk, wyjątki, podgląd rezerwacji) — http://localhost:3000/panel.html
- [x] Etap 5: kalendarz rezerwacji (rezerwacja.html) + POST /api/bookings z blokadą slotu na 15 min
- [x] Etap 6: warstwa płatności — interfejs PaymentProvider, MockProvider,
      strony /platnosc-mock.html i /rezerwacja-potwierdzona.html, webhook
      finalizujący rezerwację (idempotentny)
- [x] Etap 7: e-maile — EmailProvider + NodemailerGmailProvider, skonfigurowane
      i przetestowane z prawdziwym kontem Gmail
- [x] Etap 8: sprzątanie wygasłych blokad (jobs/releaseExpiredHolds.js,
      uruchamia się co minutę + od razu przy starcie serwera)
- [x] Etap 9: SEO — schema.org (AutoDrivingSchool), Open Graph, canonical,
      robots.txt, sitemap.xml. UWAGA: adres "jazdy-doszkalajace.example"
      to placeholder do podmiany na prawdziwą domenę w Etapie 11
- [x] Etap 10: integracja Autopay — AutopayProvider.js + webhook ITN z
      weryfikacją podpisu, oparte na publicznej dokumentacji Autopay i
      przetestowane lokalnie (hash zgodny z przykładem z dokumentacji,
      symulowane ITN poprawne/sfałszowane). NIE przetestowane z prawdziwym
      kontem — patrz sekcja "Podłączenie prawdziwej płatności" wyżej
- [ ] Etap 11: domena i hosting
