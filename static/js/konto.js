/* Strona "Moje konto" — logowanie 6-cyfrowym kodem z e-maila, uzupełnienie
   danych, moje rezerwacje (z odwołaniem), zmiana danych, wylogowanie,
   usunięcie konta. Cała logika i bezpieczeństwo są na serwerze
   (functions/api/konto/*, lib/konto.js) — ta strona tylko je pokazuje.

   Dane wstawiamy wyłącznie przez esc() — nic od użytkownika nie staje się
   HTML-em. Język: ten sam przełącznik co na całej stronie (js/i18n.js). */

(function () {
  'use strict';

  var tresc = document.getElementById('konto-tresc');
  var gora = document.getElementById('gora'); // zachód słońca, powitanie i elka
  var narysowany = ''; // ostatnio pokazany widok: karty wjeżdżają tylko za pierwszym razem
  var narysowanoDnia = '';
  // Wejście z grafiku ("Zaloguj się, żeby zobaczyć wolne terminy",
  // js/grafik.js) — po zalogowaniu z kompletem danych wracamy do grafiku.
  var POWROT_GRAFIK = /[?&]powrot=grafik(&|$)/.test(window.location.search);

  function wrocDoGrafiku() {
    window.location.replace('index.html#grafik');
  }
  var stan = { widok: 'ladowanie', email: '', konto: null, rezerwacje: [], blad: '', info: '', wysylanie: false,
    wpisane: null }; // niezapisane „Moje dane”, żeby błąd ich nie skasował

  var T = {
    pl: {
      wstep: 'Zaloguj się albo załóż konto — wystarczy e-mail. Wyślemy Ci <span class="gk-nowrap">6-cyfrowy</span> kod, bez haseł.',
      email: 'E-mail',
      wyslijKod: 'Wyślij kod',
      kodWyslany: function (e) { return 'Wysłaliśmy kod na ' + e + '. Sprawdź skrzynkę (także spam) — kod jest ważny 10 minut.'; },
      kod: 'Kod z e-maila',
      zaloguj: 'Zaloguj się',
      nowyKod: 'Wyślij nowy kod',
      zmienEmail: 'Zmień e-mail',
      uzupelnij: 'Jeszcze tylko kilka danych — podasz je raz, przy kolejnych rezerwacjach już nie trzeba.',
      imie: 'Imię i nazwisko',
      telefon: 'Telefon',
      telefonInfo: 'Na ten numer przyjdzie SMS z przypomnieniem ok. 26 h przed jazdą.',
      jezyk: 'Język wiadomości',
      zgoda: 'Akceptuję <a href="regulamin.html" target="_blank" rel="noopener">Regulamin</a> i <a href="polityka-prywatnosci.html" target="_blank" rel="noopener">Politykę prywatności</a>.',
      zapisz: 'Zapisz',
      zapisano: 'Zapisano.',
      witaj: function (i) { return 'Dzień dobry, ' + i + '!'; },
      zarezerwuj: 'Zarezerwuj jazdę',
      nadchodzace: 'Nadchodzące jazdy',
      historia: 'Historia',
      brakNadchodzacych: 'Nie masz zaplanowanych jazd.',
      brakHistorii: 'Pusto.',
      status: { wstepna: 'Wstępna — czeka na potwierdzenie', potwierdzona: 'Potwierdzona', oplacone: 'Potwierdzona', odrzucona: 'Niepotwierdzona', anulowane: 'Odwołana', wygasle: 'Wygasła', oczekuje: 'Czeka na płatność' },
      doZaplaty: 'Do zapłaty na miejscu',
      zadatekOk: 'Zadatek otrzymany ✓',
      zadatekZgl: 'Zadatek zgłoszony — czeka na sprawdzenie',
      zadatekBrak: 'Zadatek: jeszcze nie wysłany',
      szczegoly: 'Szczegóły i zadatek',
      odwolaj: 'Odwołaj',
      odwolajPytanie: function (o) { return 'Odwołać jazdę?\n' + o + '\n\nTermin wróci do grafiku. Jeśli zadatek był wpłacony, instruktor go zwróci albo przeniesie na nowy termin.'; },
      odwolano: 'Jazda odwołana. Instruktor dostał wiadomość.',
      osoba: 'Jedzie',
      mojeDane: 'Moje dane',
      wyloguj: 'Wyloguj się',
      wylogujWszedzie: 'Wyloguj ze wszystkich urządzeń',
      usun: 'Usuń konto',
      usunInfo: function (e) { return 'Usunięcie konta jest nieodwracalne. Wyślemy kod na ' + e + ' — wpisz go, żeby potwierdzić. Twoje rezerwacje zostaną u instruktora (rozliczenia) i znikną po 180 dniach.'; },
      usunPotwierdz: 'Usuń konto na zawsze',
      anuluj: 'Anuluj',
      usunieto: 'Konto usunięte.',
      zaloguj2: 'Zaloguj się',
      blad: 'Coś poszło nie tak. Spróbuj ponownie albo zadzwoń: 690\u00a0360\u00a0164.',
      wylaczone: 'Konta kursantów jeszcze nie działają. Zarezerwuj jazdę w grafiku albo zadzwoń: 690\u00a0360\u00a0164.',
      dni: ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'],
      miesiace: ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'],
      najblizsza: function (dni, o, dzien) {
        return 'Najbliższa jazda <strong>' + (dni === 0 ? 'dziś o ' + o : dni === 1 ? 'jutro o ' + o : 'za ' + dni + ' dni') + '</strong>' +
          (dni > 1 ? ': <span>' + dzien + ', ' + o + '</span>' : '');
      },
      doUstalenia: 'miejsce do ustalenia',
    },
    en: {
      wstep: 'Sign in or create an account — all you need is your e-mail. We’ll send you a <span class="gk-nowrap">6-digit</span> code, no passwords.',
      email: 'E-mail',
      wyslijKod: 'Send code',
      kodWyslany: function (e) { return 'We’ve sent a code to ' + e + '. Check your inbox (and spam) — the code is valid for 10 minutes.'; },
      kod: 'Code from the e-mail',
      zaloguj: 'Sign in',
      nowyKod: 'Send a new code',
      zmienEmail: 'Change e-mail',
      uzupelnij: 'Just a few details — you enter them once and won’t need to again for future bookings.',
      imie: 'First and last name',
      telefon: 'Phone',
      telefonInfo: 'You’ll get a text reminder at this number about 26 hours before the lesson.',
      jezyk: 'Language of messages',
      zgoda: 'I accept the <a href="regulamin.html" target="_blank" rel="noopener">Terms of Service</a> and the <a href="polityka-prywatnosci.html" target="_blank" rel="noopener">Privacy Policy</a>.',
      zapisz: 'Save',
      zapisano: 'Saved.',
      witaj: function (i) { return 'Hello, ' + i + '!'; },
      zarezerwuj: 'Book a lesson',
      nadchodzace: 'Upcoming lessons',
      historia: 'History',
      brakNadchodzacych: 'You have no lessons planned.',
      brakHistorii: 'Nothing here yet.',
      status: { wstepna: 'Provisional — awaiting confirmation', potwierdzona: 'Confirmed', oplacone: 'Confirmed', odrzucona: 'Not confirmed', anulowane: 'Cancelled', wygasle: 'Expired', oczekuje: 'Awaiting payment' },
      doZaplaty: 'To pay on the day',
      zadatekOk: 'Deposit received ✓',
      zadatekZgl: 'Deposit reported — being checked',
      zadatekBrak: 'Deposit: not sent yet',
      szczegoly: 'Details and deposit',
      odwolaj: 'Cancel',
      odwolajPytanie: function (o) { return 'Cancel this lesson?\n' + o + '\n\nThe time will go back to the schedule. If you paid a deposit, the instructor will refund it or move it to a new date.'; },
      odwolano: 'Lesson cancelled. The instructor has been notified.',
      osoba: 'Driver',
      mojeDane: 'My details',
      wyloguj: 'Sign out',
      wylogujWszedzie: 'Sign out on all devices',
      usun: 'Delete account',
      usunInfo: function (e) { return 'Deleting your account cannot be undone. We’ll send a code to ' + e + ' — enter it to confirm. Your bookings stay with the instructor (for accounting) and are deleted after 180 days.'; },
      usunPotwierdz: 'Delete my account',
      anuluj: 'Cancel',
      usunieto: 'Account deleted.',
      zaloguj2: 'Sign in',
      blad: 'Something went wrong. Please try again or call +48\u00a0690\u00a0360\u00a0164.',
      wylaczone: 'Student accounts are not available yet. Book a lesson in the schedule or call +48\u00a0690\u00a0360\u00a0164.',
      dni: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      miesiace: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      najblizsza: function (dni, o, dzien) {
        return 'Your next lesson is <strong>' + (dni === 0 ? 'today at ' + o : dni === 1 ? 'tomorrow at ' + o : 'in ' + dni + ' days') + '</strong>' +
          (dni > 1 ? ': <span>' + dzien + ', ' + o + '</span>' : '');
      },
      doUstalenia: 'meeting point to be agreed',
    },
  };

  function jezyk() {
    try {
      return window.localStorage.getItem('jd_jezyk') === 'en' ? 'en' : 'pl';
    } catch (e) {
      return 'pl';
    }
  }
  function t(k) {
    return T[jezyk()][k];
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function dwie(n) {
    return String(n).padStart(2, '0');
  }
  function godz(m) {
    return dwie(Math.floor(m / 60)) + ':' + dwie(m % 60);
  }
  function dzienTygodnia(data) {
    return t('dni')[new Date(data + 'T00:00:00Z').getUTCDay()];
  }
  function opisDaty(data) {
    var c = data.split('-');
    return dzienTygodnia(data) + ' ' + c[2] + '.' + c[1] + '.' + c[0];
  }
  /** Dzisiejsza data i minuta dnia w Warszawie */
  function teraz() {
    var c = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).format(new Date()).match(/\d+/g);
    return { data: c.slice(0, 3).join('-'), minuta: c[3] * 60 + +c[4] };
  }
  function zaIleDni(data, dzis) {
    return Math.round((Date.parse(data) - Date.parse(dzis)) / 864e5);
  }

  function api(sciezka, dane) {
    var opcje = { method: dane ? 'POST' : 'GET', headers: { Accept: 'application/json' }, credentials: 'same-origin' };
    if (dane) {
      opcje.headers['Content-Type'] = 'application/json';
      opcje.body = JSON.stringify(dane);
    }
    return fetch(sciezka, opcje).catch(function () {
      throw new Error(t('blad')); // brak internetu: po ludzku, a nie „Failed to fetch”
    }).then(function (odp) {
      return odp.json().catch(function () { return {}; }).then(function (j) {
        if (!odp.ok) {
          var e = new Error(j.blad || t('blad'));
          e.kod = j.kod;
          e.status = odp.status;
          throw e;
        }
        return j;
      });
    });
  }

  function ustaw(zmiany) {
    for (var k in zmiany) stan[k] = zmiany[k];
    rysuj();
    // Odpowiedź na „Odwołaj” i „Zapisz” stoi nad listą jazd: gdy jest poza
    // ekranem, podjeżdżamy do niej, żeby nikt jej nie przeoczył
    var odp = (stan.blad || stan.info) && tresc.querySelector('.konto-blad, .konto-info');
    if (!odp) return;
    var r = odp.getBoundingClientRect();
    if (r.top < 70 || r.bottom > window.innerHeight) odp.scrollIntoView({ block: 'center' });
  }

  /* ------------------------------------------------------------------ */
  /* Rysowanie                                                           */
  /* ------------------------------------------------------------------ */

  /** Rozwinięta część zostaje rozwinięta po przerysowaniu (np. po zmianie języka) */
  function otwarte(czesc) {
    var d = tresc.querySelector('details[data-czesc="' + czesc + '"]');
    return Boolean(d && d.open);
  }

  function komunikaty() {
    return (stan.blad ? '<p class="konto-blad" role="alert">' + esc(stan.blad) + '</p>' : '') +
      (stan.info ? '<p class="konto-info" role="status">' + esc(stan.info) + '</p>' : '');
  }

  function formularzDanych(nowy) {
    var k = stan.wpisane || stan.konto || {};
    return (
      '<form class="konto-form" id="form-profil" novalidate>' +
      '<label for="k-imie">' + t('imie') + '</label>' +
      '<input id="k-imie" name="imie" type="text" maxlength="80" autocomplete="name" required value="' + esc(k.imie) + '">' +
      '<label for="k-telefon">' + t('telefon') + '</label>' +
      '<input id="k-telefon" name="telefon" type="tel" maxlength="25" autocomplete="tel" inputmode="tel" required value="' + esc(k.telefon) + '" aria-describedby="k-telefon-info">' +
      '<p class="konto-drobne" id="k-telefon-info">' + t('telefonInfo') + '</p>' +
      '<label for="k-jezyk">' + t('jezyk') + '</label>' +
      '<select id="k-jezyk" name="jezyk"><option value="pl"' + (k.jezyk !== 'en' ? ' selected' : '') + '>Polski</option>' +
      '<option value="en"' + (k.jezyk === 'en' ? ' selected' : '') + '>English</option></select>' +
      (nowy ? '<label class="konto-zgoda"><input type="checkbox" name="zgoda" required' + (k.zgoda_regulamin ? ' checked' : '') + '> <span>' + t('zgoda') + '</span></label>' : '') +
      '<button type="submit" class="btn btn-primary"' + (stan.wysylanie ? ' disabled' : '') + '>' + t('zapisz') + '</button>' +
      '</form>'
    );
  }

  function kartaRezerwacji(r, nr, najblizsza) {
    var c = r.data.split('-');
    var miejsce = r.miejsce ? (jezyk() === 'en' ? r.miejsce.nazwa_en : r.miejsce.nazwa) : t('doUstalenia');
    var zywa = ['wstepna', 'potwierdzona', 'oplacone'].indexOf(r.status) !== -1;
    var zadatek = r.zadatek_otrzymany ? t('zadatekOk') : r.zadatek_zgloszony ? t('zadatekZgl') : t('zadatekBrak');
    var bezZadatku = r.status === 'wstepna' && !r.zadatek_otrzymany && !r.zadatek_zgloszony;
    var osoba = stan.konto && r.imie && r.imie !== stan.konto.imie ? '<p class="konto-drobne">' + t('osoba') + ': ' + esc(r.imie) + '</p>' : '';
    return (
      '<article class="konto-rez' + (najblizsza ? ' is-najblizsza' : '') + '" style="--i:' + (nr + 1) + '">' +
      '<p class="konto-dzien" aria-hidden="true"><span>' + Number(c[2]) + '</span><small>' + t('miesiace')[c[1] - 1] + '</small></p>' +
      '<div class="konto-rez-opis">' +
      '<h3 class="konto-rez-glowa">' + esc(dzienTygodnia(r.data)) + '<span class="visually-hidden"> ' + esc(c[2] + '.' + c[1] + '.' + c[0]) + ',</span> ' +
      '<span class="gk-nowrap">' + godz(r.start) + '–' + godz(r.koniec) + '</span> <small class="gk-nowrap">' + esc(r.dlugosc_opis || r.dlugosc + ' h') + '</small></h3>' +
      '<p class="konto-miejsce">' + esc(miejsce) + '</p>' + osoba + '</div><div class="konto-rez-stan">' +
      '<span class="konto-znaczek konto-znaczek-' + esc(r.status) + '">' + esc(t('status')[r.status] || r.status) + '</span>' +
      (zywa
        ? '<p class="konto-drobne">' + t('doZaplaty') + ': <strong>' + esc(r.do_zaplaty_na_miejscu) + ' zł</strong> · ' + zadatek + '</p>' +
          '<div class="konto-akcje">' +
          (r.token ? '<a class="btn ' + (bezZadatku ? 'btn-primary' : 'btn-secondary') + '" href="potwierdzenie.html?t=' + encodeURIComponent(r.token) + '">' + t('szczegoly') + '</a>' : '') +
          (r.mozna_odwolac ? '<button type="button" class="btn btn-secondary konto-odwolaj" data-id="' + esc(r.id) + '">' + t('odwolaj') + '</button>' : '') +
          '</div>'
        : '') +
      '</div></article>'
    );
  }

  /** Góra strony. Po zalogowaniu wita i mówi, kiedy najbliższa jazda, a elka
      jest tym bliżej celu, im bliżej tej jazdy (trasa zaczyna się 3 tygodnie wcześniej). */
  function rysujGore(jazda, dni) {
    var witaj = document.getElementById('gora-witaj');
    var cel = document.getElementById('gora-cel');
    var c = jazda ? jazda.data.split('-') : [];
    var panel = stan.widok === 'panel';
    gora.setAttribute('data-widok', stan.widok);
    witaj.classList.toggle('gora-wjazd', narysowany !== stan.widok);
    witaj.innerHTML = panel
      ? '<p class="gora-imie">' + esc(t('witaj')(String(stan.konto.imie).split(' ')[0])) + '</p>' +
        '<p class="gora-email" style="--i:1">' + esc(stan.konto.email) + '</p>' +
        (jazda ? '<p class="gora-najblizsza" style="--i:2">' + t('najblizsza')(dni, godz(jazda.start), dzienTygodnia(jazda.data) + ' ' + c[2] + '.' + c[1]) + '</p>' : '') +
        '<a class="btn btn-primary" style="--i:3" href="index.html#grafik">' + t('zarezerwuj') + '</a>'
      : '';
    cel.hidden = !jazda;
    cel.textContent = jazda ? c[2] + '.' + c[1] : '';
    var p = stan.widok === 'ladowanie' ? 0 : jazda ? 1 - 0.58 * Math.min(dni, 21) / 21 : 0.5;
    gora.querySelector('.gora-jazda').style.setProperty('--p', p.toFixed(3));
  }

  function rysuj() {
    var w = stan.widok;
    var html = '';
    var jazda = null; // najbliższa
    var czas = teraz();
    narysowanoDnia = czas.data;
    if (w === 'ladowanie') {
      html = '<p class="konto-laduje"><span class="visually-hidden">…</span></p>';
    } else if (w === 'wylaczone') {
      html = '<div class="konto-karta"><p>' + t('wylaczone') + '</p><a class="btn btn-primary" href="index.html#grafik">' + t('zarezerwuj') + '</a></div>';
    } else if (w === 'email') {
      html =
        '<div class="konto-karta"><p>' + t('wstep') + '</p>' + komunikaty() +
        '<form class="konto-form" id="form-email" novalidate>' +
        '<label for="k-email">' + t('email') + '</label>' +
        '<input id="k-email" name="email" type="email" maxlength="120" autocomplete="email" inputmode="email" required value="' + esc(stan.email) + '">' +
        '<button type="submit" class="btn btn-primary"' + (stan.wysylanie ? ' disabled' : '') + '>' + t('wyslijKod') + '</button>' +
        '</form></div>';
    } else if (w === 'kod') {
      html =
        '<div class="konto-karta"><p>' + esc(t('kodWyslany')(stan.email)) + '</p>' + komunikaty() +
        '<form class="konto-form" id="form-kod" novalidate>' +
        '<label for="k-kod">' + t('kod') + '</label>' +
        '<input id="k-kod" name="kod" class="konto-kod" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required>' +
        '<button type="submit" class="btn btn-primary"' + (stan.wysylanie ? ' disabled' : '') + '>' + t('zaloguj') + '</button>' +
        '</form>' +
        '<p class="konto-linki"><button type="button" class="konto-link" id="k-nowy-kod">' + t('nowyKod') + '</button> · ' +
        '<button type="button" class="konto-link" id="k-zmien-email">' + t('zmienEmail') + '</button></p></div>';
    } else if (w === 'profil') {
      html = '<div class="konto-karta"><p>' + t('uzupelnij') + '</p>' + komunikaty() + formularzDanych(true) + '</div>';
    } else if (w === 'panel') {
      var nadchodzace = stan.rezerwacje.filter(function (r) {
        return r.data >= czas.data && ['wstepna', 'potwierdzona', 'oplacone'].indexOf(r.status) !== -1;
      }).reverse();
      var historia = stan.rezerwacje.filter(function (r) {
        return nadchodzace.indexOf(r) === -1;
      });
      jazda = nadchodzace.filter(function (r) {
        return r.data > czas.data || r.koniec > czas.minuta;
      })[0] || null;
      html =
        komunikaty() +
        '<div class="konto-uklad"><div>' +
        '<h2 class="konto-naglowek">' + t('nadchodzace') + '</h2>' +
        (nadchodzace.length
          ? nadchodzace.map(function (r, i) { return kartaRezerwacji(r, i, r === jazda); }).join('')
          : '<p class="konto-pusto">' + t('brakNadchodzacych') + '</p>') +
        '</div><div class="konto-bok">' +
        (historia.length
          ? '<details class="konto-historia"' + (otwarte('historia') ? ' open' : '') + ' data-czesc="historia"><summary>' + t('historia') + ' (' + historia.length + ')</summary>' +
            historia.map(function (r, i) { return kartaRezerwacji(r, i); }).join('') + '</details>'
          : '') +
        '<details class="konto-historia"' + (stan.wpisane || otwarte('dane') ? ' open' : '') + ' data-czesc="dane"><summary>' + t('mojeDane') + '</summary><div class="konto-karta">' + formularzDanych(false) + '</div></details>' +
        '<div class="konto-akcje konto-stopka">' +
        '<button type="button" class="btn btn-secondary" id="k-wyloguj">' + t('wyloguj') + '</button>' +
        '<button type="button" class="konto-link" id="k-wyloguj-wszedzie">' + t('wylogujWszedzie') + '</button>' +
        '<button type="button" class="konto-link konto-ostrozny" id="k-usun">' + t('usun') + '</button>' +
        '</div></div></div>';
    } else if (w === 'usun') {
      html =
        '<div class="konto-karta"><p>' + esc(t('usunInfo')(stan.konto.email)) + '</p>' + komunikaty() +
        '<form class="konto-form" id="form-usun" novalidate>' +
        '<label for="k-kod-usun">' + t('kod') + '</label>' +
        '<input id="k-kod-usun" name="kod" class="konto-kod" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required>' +
        '<button type="submit" class="btn btn-primary konto-ostrozny"' + (stan.wysylanie ? ' disabled' : '') + '>' + t('usunPotwierdz') + '</button>' +
        '</form><p class="konto-linki"><button type="button" class="konto-link" id="k-usun-anuluj">' + t('anuluj') + '</button></p></div>';
    } else if (w === 'usuniete') {
      html = '<div class="konto-karta"><p>' + t('usunieto') + '</p><button type="button" class="btn btn-primary" id="k-od-nowa">' + t('zaloguj2') + '</button></div>';
    }
    rysujGore(jazda, jazda ? zaIleDni(jazda.data, czas.data) : 0);
    tresc.classList.toggle('konto-wjazd', narysowany !== w);
    narysowany = w;
    tresc.innerHTML = html;
    var pierwsze = tresc.querySelector('input:not([type=checkbox])');
    if (pierwsze && (w === 'email' || w === 'kod' || w === 'usun') && !pierwsze.value) pierwsze.focus();
  }

  /* ------------------------------------------------------------------ */
  /* Akcje                                                               */
  /* ------------------------------------------------------------------ */

  function bladNaEkran(err) {
    if (err.status === 401) return start();
    ustaw({ wysylanie: false, blad: err.message, info: '' });
    var adres = tresc.querySelector('#k-email'); // zły adres: kursor wraca do pola
    if (adres) adres.focus();
  }

  function wyslijKod(email) {
    ustaw({ wysylanie: true, email: email, blad: '', info: '' }); // po błędzie adres zostaje w polu
    return api('/api/konto/kod', { email: email, jezyk: jezyk() })
      .then(function () {
        ustaw({ wysylanie: false, email: email, widok: stan.widok === 'usun' ? 'usun' : 'kod' });
      })
      .catch(bladNaEkran);
  }

  function wczytajPanel() {
    return api('/api/konto/rezerwacje').then(function (d) {
      ustaw({ widok: 'panel', rezerwacje: d.rezerwacje, wysylanie: false });
    });
  }

  function poZalogowaniu(konto) {
    stan.konto = konto;
    if (!konto.kompletny) return ustaw({ widok: 'profil', wysylanie: false, blad: '', info: '' });
    if (POWROT_GRAFIK) return wrocDoGrafiku();
    return wczytajPanel();
  }

  tresc.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    if (f.id === 'form-email') {
      wyslijKod(f.elements.email.value.trim());
    } else if (f.id === 'form-kod') {
      ustaw({ wysylanie: true, blad: '' });
      api('/api/konto/weryfikuj', { email: stan.email, kod: f.elements.kod.value.trim(), jezyk: jezyk() })
        .then(function (d) {
          stan.wpisane = null; // dane poprzedniej osoby na tym samym urządzeniu
          return poZalogowaniu(d.konto);
        })
        .catch(bladNaEkran);
    } else if (f.id === 'form-profil') {
      var dane = {
        imie: f.elements.imie.value,
        telefon: f.elements.telefon.value,
        jezyk: f.elements.jezyk.value,
        zgoda_regulamin: f.elements.zgoda ? f.elements.zgoda.checked : undefined,
      };
      var bylNowy = stan.widok === 'profil';
      ustaw({ wysylanie: true, blad: '', info: '', wpisane: dane });
      api('/api/konto/profil', dane)
        .then(function (d) {
          stan.konto = d.konto;
          stan.wpisane = null;
          if (bylNowy && POWROT_GRAFIK && d.konto.kompletny) return wrocDoGrafiku();
          stan.info = bylNowy ? '' : t('zapisano');
          return wczytajPanel();
        })
        .catch(bladNaEkran);
    } else if (f.id === 'form-usun') {
      ustaw({ wysylanie: true, blad: '' });
      api('/api/konto/usun', { kod: f.elements.kod.value.trim() })
        .then(function () {
          ustaw({ widok: 'usuniete', konto: null, rezerwacje: [], wysylanie: false });
        })
        .catch(bladNaEkran);
    }
  });

  tresc.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'k-nowy-kod') return wyslijKod(stan.email);
    if (b.id === 'k-zmien-email') return ustaw({ widok: 'email', blad: '', info: '' });
    if (b.id === 'k-wyloguj' || b.id === 'k-wyloguj-wszedzie') {
      return api('/api/konto/wyloguj', { wszedzie: b.id === 'k-wyloguj-wszedzie' }).then(function () {
        ustaw({ widok: 'email', konto: null, rezerwacje: [], blad: '', info: '', wpisane: null });
      }).catch(bladNaEkran);
    }
    if (b.id === 'k-usun') {
      ustaw({ widok: 'usun', blad: '', info: '' });
      return wyslijKod(stan.konto.email);
    }
    if (b.id === 'k-usun-anuluj') return wczytajPanel().catch(bladNaEkran);
    if (b.id === 'k-od-nowa') return ustaw({ widok: 'email', email: '' });
    if (b.classList.contains('konto-odwolaj')) {
      var id = Number(b.dataset.id);
      var r = stan.rezerwacje.filter(function (x) { return x.id === id; })[0];
      if (!r || !window.confirm(t('odwolajPytanie')(opisDaty(r.data) + ' ' + godz(r.start) + '–' + godz(r.koniec)))) return;
      b.disabled = true;
      api('/api/konto/rezerwacje', { id: id, jezyk: jezyk() })
        .then(function (d) {
          ustaw({ rezerwacje: d.rezerwacje, info: t('odwolano'), blad: '' });
        })
        .catch(bladNaEkran);
    }
  });

  // Przełącznik PL / EN na górze strony — przerysowujemy teksty
  document.addEventListener('jd:jezyk', rysuj);

  // Karta otwarta od wczoraj: „jutro” musi zmienić się w „dziś”
  function poPowrocie() {
    if (!document.hidden && stan.widok === 'panel' && teraz().data !== narysowanoDnia) rysuj();
  }
  document.addEventListener('visibilitychange', poPowrocie);
  window.addEventListener('pageshow', poPowrocie);

  function start() {
    ustaw({ widok: 'ladowanie', blad: '', info: '', wysylanie: false });
    api('/api/konto/ja')
      .then(function (d) {
        if (!d.zalogowany) return ustaw({ widok: 'email' });
        return poZalogowaniu(d.konto);
      })
      .catch(function (err) {
        if (err.kod === 'KONTA_WYLACZONE') return ustaw({ widok: 'wylaczone' });
        ustaw({ widok: 'email', blad: err.message });
      });
  }

  start();
})();
