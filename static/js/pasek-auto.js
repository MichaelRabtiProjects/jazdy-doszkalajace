/* Ruchome paski — galeria i opinie.

   Znaczniki w HTML-u:
     [data-pasek-auto="plynie"]  — jedzie powoli i bez końca (galeria)
     [data-pasek-auto="krok"]    — sunie bardzo wolno, żeby dało się czytać,
                                   a co chwilę podjeżdża następna karta
                                   (opinie); karty kołyszą się przy tym jak
                                   szyldy; na telefonie karta jest na środku
     [data-pasek-tor]            — kontener z kartami
     [data-pasek-kreski]         — kreski jak pasy ruchu: która karta teraz
     [data-pasek-prev|next|stop] — przyciski

   Jak to działa:
   - Każda karta dostaje własną pozycję (transform), więc pasek zapętla się
     bez szwu i bez kopiowania kart. Karta, która wyjechała z lewej, wraca
     z prawej.
   - Pasek ma pęd: rozpędzony ręką zwalnia łagodnie do swojej prędkości,
     a nie staje w miejscu. Dojazd do karty liczy tłumiona sprężyna, a kołysanie
     opinii wahadło. Przewijanie strony lekko popycha paski, a na telefonie
     tylko kołysze kartą opinii, żeby jej nie wypchnąć z ekranu.
   - Mysz nad paskiem, palec, fokus z klawiatury i otwarty podgląd
     zatrzymują ruch. Poza ekranem i w tle nic się nie liczy.
   - „Ogranicz animacje” w systemie: pasek stoi, przesuwa się tylko ręką.

   Bez tego skryptu to zwykły rząd kart przewijany w bok.
   Czysty JavaScript, zero bibliotek. */

(function () {
  'use strict';

  var PREDKOSC = 34; // galeria: piksele na sekundę
  var DRYF = 14; // opinie: tak wolno suną, zanim podjedzie następna karta
  var SPREZYNA = 8; // im więcej, tym szybszy dojazd do karty
  var SPREZYNA_SAMA = 5.5; // opinie podjeżdżające same: łagodniej niż po kliknięciu
  var KOLYSANIE = 2; // opinie: największe wychylenie karty w stopniach
  var MACHNIECIE = 250; // opinie na telefonie: tak szybki ruch palca zawsze zmienia kartę (piksele na sekundę)
  var PROG = 6; // od tylu pikseli ruch palca to przeciąganie, a nie klik
  var POLE = 146000; // opinie: ile pikseli kwadratowych ma karta na komputerze

  var spokoj = window.matchMedia('(prefers-reduced-motion: reduce)');

  function reszta(a, n) {
    return ((a % n) + n) % n;
  }

  function uruchom(sekcja) {
    var tor = sekcja.querySelector('[data-pasek-tor]');
    if (!tor || !tor.children.length) return;
    var plynie = sekcja.getAttribute('data-pasek-auto') === 'plynie';
    var kreski = sekcja.querySelector('[data-pasek-kreski]');
    var stopBtn = sekcja.querySelector('[data-pasek-stop]');
    var strzalki = [sekcja.querySelector('[data-pasek-prev]'), sekcja.querySelector('[data-pasek-next]')];

    var karty = []; // {el, szer, wys, punkt, y, x, blisko}
    var W = 0; // szerokość okna paska
    var P = 0; // długość jednej pętli
    var kotwica = 0; // gdzie na ekranie stoi aktywna karta
    var zapas = 0; // o ile poza ekranem jeszcze rysujemy
    var petla = true;
    var srodek = false; // aktywna karta na środku (telefon) czy przy lewym marginesie
    var margines = 0;
    var okrazenie = false; // dopiero potem pokazujemy karty sprzed pierwszej
    var min = 0; // granice, gdy kart jest za mało na pętlę
    var max = 0;

    var x = 0; // który punkt paska stoi teraz przy kotwicy
    var v = 0; // prędkość, piksele na sekundę
    var cel = null; // dokąd jedzie sprężyna (null = jazda swobodna)
    var celNr = -1;
    var zReki = false; // jedzie do karty po machnięciu palcem
    var teraz = -1; // numer aktywnej karty
    var sprezyna = SPREZYNA;
    var pochyl = 0; // galeria: przekoszenie przy dużej prędkości
    var kat = 0; // opinie: wychylenie wahadła i jego prędkość
    var katV = 0;
    var podmuch = 0; // telefon: przewijana strona odchyla kartę opinii

    var stan = { widoczny: false, wjazd: true, mysz: false, fokus: false, stop: false, podglad: false, trzyma: false };
    var wolneOd = 0; // do tej chwili pasek nie rusza sam
    var budzik = null;
    var klatkaId = null;
    var poprzednia = 0;

    /* ---- Wymiary ------------------------------------------------------- */

    function przelicz() {
      var styl = getComputedStyle(tor);
      var odstep = parseFloat(styl.columnGap) || 0;
      var najwyzsza = 0;
      var najszersza = 0;
      W = tor.clientWidth;
      srodek = !plynie && W < 720;
      margines = Math.max((W - 1240) / 2 + 32, Math.min(32, Math.max(20, W * 0.03)));
      karty = [];
      // Najpierw wszystkie szerokości, potem wszystkie pomiary: przeglądarka
      // liczy układ raz, a nie od nowa przy każdej karcie
      var wysToru = tor.clientHeight;
      var widoczne = Array.prototype.filter.call(tor.children, function (el) { return !el.hidden; });
      var proporcje = widoczne.map(function (el) {
        // Proporcje znamy z width/height w HTML-u, zanim zdjęcie się pobierze
        var img = el.querySelector('img');
        var prop = img && img.getAttribute('width') / img.getAttribute('height');
        if (plynie && prop) el.style.width = Math.round(wysToru * prop) + 'px';
        if (!plynie && prop) {
          // Niski zrzut dostaje szerszą kartę, wysoki węższą
          var w = Math.sqrt((srodek ? W * W * 0.6 : POLE) * prop);
          el.style.width = Math.round(Math.min(w, srodek ? W * 0.79 : 500)) + 'px';
        }
        return prop;
      });
      widoczne.forEach(function (el, i) {
        var prop = proporcje[i];
        // luz: każda karta kołysze się trochę inaczej
        var k = { el: el, szer: el.offsetWidth, wys: 0, punkt: 0, y: 0, x: null, blisko: false, luz: 0.75 + ((i * 37) % 11) / 20 };
        k.wys = !plynie && prop ? k.szer / prop : el.offsetHeight;
        najwyzsza = Math.max(najwyzsza, k.wys);
        najszersza = Math.max(najszersza, k.szer);
        karty.push(k);
      });
      if (!plynie) {
        // Cienie kart wychodzą poza pasek górą i dołem (css: overflow-y: visible)
        tor.style.height = Math.ceil(najwyzsza) + 8 + 'px';
      }
      var wys = tor.clientHeight;
      var dl = 0;
      karty.forEach(function (k) {
        k.punkt = srodek ? dl + k.szer / 2 : dl;
        k.y = (wys - k.wys) / 2;
        dl += k.szer + odstep;
      });
      P = dl;
      zapas = najszersza + odstep;
      petla = P >= W + zapas;
      kotwica = srodek ? W / 2 : margines;
      if (!petla && karty.length) {
        // Za mało kart na pętlę: zwykły rząd od pierwszej do ostatniej
        min = karty[0].punkt;
        max = srodek ? karty[karty.length - 1].punkt : Math.max(min, P - odstep - (W - 2 * margines));
      }
      sekcja.classList.toggle('is-calosc', !petla && min === max);
      kreskiOdNowa();
    }

    function kreskiOdNowa() {
      if (!kreski) return;
      if (kreski.children.length !== karty.length) {
        kreski.textContent = '';
        karty.forEach(function () {
          kreski.appendChild(document.createElement('i'));
        });
      }
      oznacz(true);
    }

    /* ---- Rysowanie ----------------------------------------------------- */

    function odleglosc(punkt) {
      // Najkrótsza droga od punktu przy kotwicy, w obie strony pętli
      var d = punkt - x;
      return petla ? reszta(d + P / 2, P) - P / 2 : d;
    }

    /** Pasek cofnął się przed pierwszą kartę: pokazują się te, które stoją
        przed nią, żeby z lewej nie było dziury. */
    function odslonPoprzednie() {
      if (karty.length && x < karty[0].punkt - 4) okrazenie = true;
    }

    function rysuj() {
      var lewo = -kotwica - zapas;
      if (x > kotwica + zapas) okrazenie = true;
      for (var i = 0; i < karty.length; i++) {
        var k = karty[i];
        var d = k.punkt - x;
        if (petla) d = reszta(d - lewo, P) + lewo;
        var ekran = kotwica + d - (srodek ? k.szer / 2 : 0);
        var przed = petla && !okrazenie && x + d < -1;
        if (przed !== k.przed) {
          k.przed = przed;
          k.el.classList.toggle('is-przed', przed);
        }
        var blisko = ekran > -zapas - 40 && ekran < W + zapas + 40;
        if (blisko !== k.blisko) {
          k.blisko = blisko;
          k.el.classList.toggle('is-blisko', blisko);
        } else if (!blisko && k.x !== null) {
          continue; // poza ekranem przed i po: nie ma czego ruszać
        }
        k.x = ekran;
        var y = k.y;
        var ksztalt = '';
        if (plynie) {
          if (Math.abs(pochyl) > 0.05) ksztalt = ' skewX(' + pochyl.toFixed(2) + 'deg)';
        } else {
          // Karta, która wychodzi z kadru, lekko się cofa
          var bok = srodek
            ? Math.abs(d) / (k.szer * 1.1)
            : Math.max(margines - ekran, ekran + k.szer - (W - margines), 0) / k.szer;
          bok = Math.min(bok, 1);
          var skala = 1 - (srodek ? 0.06 : 0.12) * bok * (2 - bok);
          y += ((1 - skala) * k.wys) / 2; // karta wisi za górny brzeg (glowna.css), a maleje do środka
          ksztalt = ' scale(' + skala.toFixed(4) + ')';
          if (Math.abs(kat) > 0.02) ksztalt += ' rotate(' + (kat * k.luz).toFixed(2) + 'deg)';
        }
        // Daleka karta bez „3d”, żeby nie dostawała własnej warstwy (glowna.css)
        k.el.style.transform = (blisko ? 'translate3d(' : 'translate(') + ekran.toFixed(2) + 'px,' + y.toFixed(1) + (blisko ? 'px,0)' : 'px)') + ksztalt;
      }
      oznacz(false);
    }

    /** Zdjęcia zaraz obok ekranu pobieramy wcześniej, żeby nie wjeżdżały puste. */
    function wczytajBliskie() {
      if (!stan.blisko) return;
      karty.forEach(function (k) {
        if (k.wczytana || k.x === null) return;
        var d = odleglosc(k.punkt) + kotwica;
        if (d > -W * 0.5 - k.szer && d < Math.max(W * 1.6, 1200)) {
          var img = k.el.querySelector('img');
          if (img) img.loading = 'eager';
          k.wczytana = true;
        }
      });
    }

    function najblizsza() {
      var nr = 0;
      var naj = Infinity;
      for (var i = 0; i < karty.length; i++) {
        var d = Math.abs(odleglosc(karty[i].punkt));
        if (d < naj) {
          naj = d;
          nr = i;
        }
      }
      return nr;
    }

    function oznacz(wymus) {
      if (!karty.length) return;
      var nr = najblizsza();
      if (nr === teraz && !wymus) return;
      teraz = nr;
      wczytajBliskie();
      if (kreski) {
        for (var i = 0; i < kreski.children.length; i++) kreski.children[i].classList.toggle('is-teraz', i === nr);
      }
      // Tab wchodzi na jedną, aktywną kartę; dalej strzałkami
      var fokus = document.activeElement;
      karty.forEach(function (k, i) {
        k.el.tabIndex = tor.contains(fokus) ? (k.el === fokus ? 0 : -1) : i === nr ? 0 : -1;
      });
    }

    /* ---- Pętla ruchu --------------------------------------------------- */

    /** Strona powiększona dwoma palcami: ktoś czyta z bliska, więc pasek stoi,
        a palec przesuwa widok, a nie karty. */
    function powiekszona() {
      return !!window.visualViewport && window.visualViewport.scale > 1.02;
    }

    function samMoze(czas) {
      return !spokoj.matches && stan.widoczny && !document.hidden && !stan.mysz && !stan.fokus && !stan.stop &&
        !stan.podglad && !stan.trzyma && petla && czas >= wolneOd && !powiekszona();
    }
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () {
        tor.style.touchAction = powiekszona() ? 'auto' : '';
        rusz();
      });
    }

    /** Ktoś właśnie sam przesunął pasek: chwila spokoju, potem rusza dalej. */
    function odczekaj(ms) {
      wolneOd = performance.now() + ms;
      clearTimeout(budzik);
      budzik = setTimeout(rusz, ms + 20);
    }

    function klatka(czas) {
      klatkaId = null;
      var dt = Math.min((czas - poprzednia) / 1000, 0.05);
      poprzednia = czas;
      if (chwyt && v && czas - chwyt.probki[chwyt.probki.length - 1][0] > 90) v = 0; // palec stoi
      if (dt > 0 && !stan.trzyma) {
        var docelowa = samMoze(czas) ? (plynie ? PREDKOSC : DRYF) : 0;
        if (cel !== null) {
          // Sprężyna z tłumieniem krytycznym: dojeżdża i nie buja. W opiniach cel
          // sunie razem z paskiem, więc po dojeździe nic nie staje w miejscu
          var dryf = plynie ? 0 : docelowa;
          var o = x - cel;
          var e = Math.exp(-sprezyna * dt);
          var t = (v - dryf + sprezyna * o) * dt;
          cel += dryf * dt;
          x = cel + (o + t) * e;
          v = (v - dryf - sprezyna * t) * e + dryf;
          if (Math.abs(x - cel) < 0.3 && Math.abs(v - dryf) < 6) {
            x = cel;
            v = dryf;
            cel = null;
            celNr = -1;
            if (petla) x = reszta(x, P);
            odliczajOdNowa();
            odliczanie();
          }
        } else {
          // Rozpędzony pasek hamuje dłużej niż rusza
          v += (docelowa - v) * (1 - Math.exp(-dt * (Math.abs(v) > PREDKOSC * 1.5 ? 2.1 : 3.4)));
          x += v * dt;
          odslonPoprzednie();
          if (!petla) {
            if (x < min || x > max) cel = Math.min(Math.max(x, min), max);
          }
        }
      }
      if (plynie) {
        var p = Math.abs(v) < 160 || spokoj.matches ? 0 : Math.max(-2.4, Math.min(2.4, v / 700));
        pochyl += (p - pochyl) * (1 - Math.exp(-dt * 9));
      } else if (spokoj.matches) {
        kat = katV = podmuch = 0;
      } else {
        // Wahadło: karty zostają w tyle, gdy pasek rusza, i dobujają się po dojeździe
        var wychyl = Math.max(-KOLYSANIE, Math.min(KOLYSANIE, podmuch - v / 230));
        podmuch *= Math.exp(-dt * 8);
        katV += ((wychyl - kat) * 72 - katV * 4.6) * dt;
        kat += katV * dt;
      }
      rysuj();
      if (trzebaRysowac(czas)) klatkaId = requestAnimationFrame(klatka);
      else odliczanie();
    }

    /** Pasek, który zniknął z ekranu, dokończy tylko zaczęty ruch: inaczej
        karta, której kawałek jeszcze widać, zastygłaby przechylona. */
    function trzebaRysowac(czas) {
      return cel !== null || stan.trzyma || Math.abs(v) > 0.6 || Math.abs(pochyl) > 0.06 ||
        Math.abs(kat) > 0.02 || Math.abs(katV) > 0.2 || samMoze(czas);
    }

    function rusz() {
      if (klatkaId === null && stan.widoczny) {
        poprzednia = performance.now();
        klatkaId = requestAnimationFrame(klatka);
      }
      odliczanie();
    }

    /** Opinie: aktywna kreska wypełnia się (ile — mówi --postoj w CSS),
        a gdy dojdzie do końca, podjeżdża następna karta. */
    function odliczanie() {
      if (plynie || !kreski) return;
      var gra = !spokoj.matches && !stan.stop && petla;
      kreski.classList.toggle('is-odlicza', gra);
      kreski.classList.toggle('is-stoi', gra && (!samMoze(performance.now()) || cel !== null || stan.wjazd));
    }

    /** Pasek wrócił do tej samej karty (ktoś go dotknął w chwili, gdy miał
        ruszyć): pełna kreska już się nie wypełni, więc zaczyna od zera. */
    function odliczajOdNowa() {
      var kreska = !plynie && kreski && kreski.children[teraz];
      if (!kreska) return;
      kreska.classList.remove('is-teraz');
      void kreska.offsetWidth;
      kreska.classList.add('is-teraz');
    }

    /* ---- Dojazd do karty ----------------------------------------------- */

    function jedz(nr, kierunek, odRazu, sama) {
      if (!karty.length) return;
      zReki = false;
      sprezyna = sama ? SPREZYNA_SAMA : SPREZYNA;
      nr = reszta(nr, karty.length);
      var d = odleglosc(karty[nr].punkt);
      if (petla && kierunek > 0 && d < -1) d += P;
      if (petla && kierunek < 0 && d > 1) d -= P;
      var dokad = x + d;
      if (sama) dokad -= DRYF * 1.2; // potem dalej wolno sunie, więc staje trochę przed miejscem
      if (!petla) dokad = Math.min(Math.max(dokad, min), max);
      if (dokad < -1) okrazenie = true;
      if (odRazu || spokoj.matches) {
        x = petla ? reszta(dokad, P) : dokad;
        v = 0;
        cel = null;
        celNr = -1;
        rysuj();
      } else {
        cel = dokad;
        celNr = nr;
      }
      rusz();
    }

    function nastepna(kierunek) {
      var od = celNr >= 0 ? celNr : teraz;
      // W galerii pasek stoi między kartami: strzałka wstecz najpierw
      // dosuwa tę, która już częściowo wyjechała
      if (plynie && celNr < 0) {
        var d = odleglosc(karty[od].punkt);
        if (kierunek > 0 && d > 12) od -= 1;
        if (kierunek < 0 && d < -12) od += 1;
      }
      if (!petla) {
        if (kierunek > 0 && x >= max - 2) od = -1;
        if (kierunek < 0 && x <= min + 2) od = karty.length;
      }
      odczekaj(2200);
      jedz(od + kierunek, petla ? kierunek : 0);
    }

    strzalki.forEach(function (btn, i) {
      if (btn) btn.addEventListener('click', function () { nastepna(i ? 1 : -1); });
    });

    if (stopBtn) {
      stopBtn.addEventListener('click', function () {
        stan.stop = !stan.stop;
        stopBtn.setAttribute('aria-pressed', String(stan.stop));
        rusz();
      });
    }

    if (kreski) {
      kreski.addEventListener('click', function (e) {
        // Aktywna kreska jest dłuższa od reszty, więc szukamy najbliższej
        var nr = -1;
        var naj = Infinity;
        Array.prototype.forEach.call(kreski.children, function (k, i) {
          var r = k.getBoundingClientRect();
          var d = Math.max(r.left - e.clientX, e.clientX - r.right, 0);
          if (d < naj) {
            naj = d;
            nr = i;
          }
        });
        if (nr < 0) return;
        odczekaj(2200);
        jedz(nr, 0);
      });
      kreski.addEventListener('animationend', function (e) {
        if (e.animationName === 'odliczanie' && samMoze(performance.now())) jedz(teraz + 1, 1, false, true);
      });
    }

    /* ---- Mysz i palec --------------------------------------------------- */

    var chwyt = null; // {id, x0, y0, start, nr, ruszyl, probki}
    var blokujKlik = false;

    tor.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || chwyt || powiekszona()) return;
      // Kolejne szybkie machnięcie liczy się od karty, do której pasek właśnie jedzie
      var skad = zReki && celNr >= 0 ? celNr : teraz;
      chwyt = { id: e.pointerId, x0: e.clientX, y0: e.clientY, start: x, nr: skad, ruszyl: false, probki: [[e.timeStamp, e.clientX]] };
      blokujKlik = Math.abs(v) > 200; // złapanie rozpędzonego paska to nie klik w zdjęcie
      stan.trzyma = true;
      cel = null;
      celNr = -1;
      v = 0;
      rusz();
    });

    tor.addEventListener('pointermove', function (e) {
      if (!chwyt || e.pointerId !== chwyt.id) return;
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) {
        pusc(e); // przycisk puszczony poza oknem przeglądarki
        return;
      }
      var dx = e.clientX - chwyt.x0;
      if (!chwyt.ruszyl) {
        if (Math.abs(dx) < PROG || Math.abs(dx) < Math.abs(e.clientY - chwyt.y0)) return;
        chwyt.ruszyl = true;
        chwyt.x0 += dx > 0 ? PROG : -PROG; // bez szarpnięcia na starcie
        dx = e.clientX - chwyt.x0;
        tor.classList.add('is-przeciagany');
        try { tor.setPointerCapture(e.pointerId); } catch (err) { /* wskaźnik już puszczony */ }
      }
      var nowe = chwyt.start - dx;
      if (!petla) {
        // Na końcu rzędu pasek stawia opór
        if (nowe < min) nowe = min - (min - nowe) * 0.35;
        if (nowe > max) nowe = max + (nowe - max) * 0.35;
      }
      x = nowe;
      odslonPoprzednie();
      chwyt.probki.push([e.timeStamp, e.clientX]);
      while (chwyt.probki.length > 2 && e.timeStamp - chwyt.probki[0][0] > 90) chwyt.probki.shift();
      v = predkoscReki(e.timeStamp);
    });

    function predkoscReki(czas) {
      var a = chwyt.probki[0];
      var b = chwyt.probki[chwyt.probki.length - 1];
      if (czas - b[0] > 70 || b[0] - a[0] < 8) return 0;
      return Math.max(-4200, Math.min(4200, (-(b[1] - a[1]) / (b[0] - a[0])) * 1000));
    }

    function pusc(e) {
      if (!chwyt || e.pointerId !== chwyt.id) return;
      var ruszyl = chwyt.ruszyl;
      v = ruszyl && e.type === 'pointerup' ? predkoscReki(e.timeStamp) : 0;
      var skad = chwyt.nr;
      var wTeStrone = v * (x - chwyt.start) > 0;
      chwyt = null;
      stan.trzyma = false;
      tor.classList.remove('is-przeciagany');
      if (ruszyl) {
        blokujKlik = true;
        odczekaj(e.pointerType === 'mouse' ? 0 : plynie ? 1600 : 2400);
        if (!plynie) {
          // Opinie: dojazd do karty, do której i tak dotarłby rozpęd
          var stare = x;
          x += v * 0.42;
          var nr = najblizsza();
          x = stare;
          if (srodek) {
            // Telefon: jedno machnięcie, nawet krótkie, to dokładnie jedna karta
            var ile = nr - skad;
            if (petla) ile = reszta(ile + karty.length / 2, karty.length) - karty.length / 2;
            if (wTeStrone && Math.abs(v) > MACHNIECIE) ile = v;
            nr = skad + Math.max(-1, Math.min(1, ile));
          }
          jedz(nr, 0);
          zReki = true;
        } else if (spokoj.matches) {
          v = 0;
        }
      } else if (!plynie) {
        jedz(teraz, 0);
      }
      setTimeout(function () { blokujKlik = false; }, 0);
      rusz();
    }
    // Na oknie, nie na pasku: przycisk można puścić już poza nim
    window.addEventListener('pointerup', pusc);
    window.addEventListener('pointercancel', pusc);

    // Puszczenie po przeciągnięciu nie może otworzyć podglądu zdjęcia
    tor.addEventListener('click', function (e) {
      if (!blokujKlik) return;
      e.preventDefault();
      e.stopPropagation();
      blokujKlik = false;
    }, true);
    tor.addEventListener('dragstart', function (e) { e.preventDefault(); });

    tor.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      stan.mysz = true;
      rusz();
    });
    tor.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      stan.mysz = false;
      rusz();
    });

    // Touchpad i kółko w bok (albo z Shiftem)
    var timerKolka = null;
    tor.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      cel = null;
      celNr = -1;
      v = 0;
      x += e.deltaX * (e.deltaMode === 1 ? 24 : 1);
      if (!petla) x = Math.min(Math.max(x, min), max);
      odslonPoprzednie();
      odczekaj(1600);
      clearTimeout(timerKolka);
      timerKolka = setTimeout(function () { if (!plynie) jedz(teraz, 0); }, 160);
      rysuj();
      rusz();
    }, { passive: false });

    /* ---- Klawiatura ----------------------------------------------------- */

    tor.addEventListener('focusin', function (e) {
      var zKlawiatury = true;
      try { zKlawiatury = e.target.matches(':focus-visible'); } catch (err) { /* stara przeglądarka */ }
      if (!zKlawiatury) return;
      stan.fokus = true;
      for (var i = 0; i < karty.length; i++) if (karty[i].el === e.target) jedz(i, 0);
      rusz();
    });
    tor.addEventListener('focusout', function (e) {
      if (e.relatedTarget && tor.contains(e.relatedTarget)) return;
      stan.fokus = false;
      rusz();
    });
    tor.addEventListener('keydown', function (e) {
      var kier = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!kier) return;
      e.preventDefault();
      var nr = 0;
      karty.forEach(function (k, i) { if (k.el === document.activeElement) nr = i; });
      nr = petla ? reszta(nr + kier, karty.length) : Math.min(Math.max(nr + kier, 0), karty.length - 1);
      stan.fokus = true;
      karty.forEach(function (k, i) { k.el.tabIndex = i === nr ? 0 : -1; });
      karty[nr].el.focus({ preventScroll: true });
      jedz(nr, 0); // po focus(): inaczej Tab wracałby do poprzedniej karty
    });

    /* ---- Podgląd (js/podglad.js) ---------------------------------------- */

    document.addEventListener('jd:podglad', function (e) {
      stan.podglad = e.detail.otwarty;
      rusz();
    });
    // Zamykany podgląd wraca do karty, na której ktoś skończył oglądać
    tor.addEventListener('jd:pasek-pokaz', function (e) {
      for (var i = 0; i < karty.length; i++) if (karty[i].el === e.target) jedz(i, 0, true);
      odczekaj(1500);
    });

    /* ---- Start, rozmiar, widoczność -------------------------------------- */

    function odNowa(naPoczatek) {
      var nr = naPoczatek ? 0 : Math.max(teraz, 0);
      teraz = -1;
      cel = null;
      celNr = -1;
      v = 0;
      przelicz();
      if (!karty.length) return;
      x = karty[Math.min(nr, karty.length - 1)].punkt;
      if (!petla) x = Math.min(Math.max(x, min), max);
      if (naPoczatek) okrazenie = false;
      karty.forEach(function (k) { k.x = null; k.blisko = false; k.el.classList.remove('is-blisko'); });
      rysuj();
      oznacz(true);
      rusz();
    }

    tor.classList.add('is-silnik');
    odNowa(true);

    var szerokosc = W;
    var poZmianie = function () {
      // Na telefonie pasek adresu zmienia tylko wysokość — wtedy nic nie rób
      if (tor.clientWidth === szerokosc) return;
      szerokosc = tor.clientWidth;
      odNowa(false);
    };
    if ('ResizeObserver' in window) new ResizeObserver(poZmianie).observe(tor);
    else window.addEventListener('resize', poZmianie);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (w) {
        stan.widoczny = w[0].isIntersecting;
        if (stan.widoczny && stan.wjazd) {
          // Pierwszy raz na ekranie: karty podjeżdżają z prawej i hamują
          stan.wjazd = false;
          if (!spokoj.matches && petla) {
            cel = x;
            x -= Math.min(W * 0.5, 420);
          }
        }
        rusz();
      }, { threshold: plynie ? 0 : 0.25 }).observe(tor);
      new IntersectionObserver(function (w) {
        stan.blisko = w[0].isIntersecting;
        wczytajBliskie();
      }, { rootMargin: '700px 0px' }).observe(tor);
    } else {
      stan.widoczny = stan.blisko = true;
      stan.wjazd = false;
    }
    document.addEventListener('visibilitychange', rusz);
    if (spokoj.addEventListener) spokoj.addEventListener('change', rusz);

    // Filtr opinii (main.js) zmienia liczbę kart
    tor.addEventListener('jd:pasek-zmiana', function () { odNowa(true); });

    // Przewijanie strony lekko popycha pasek, a na telefonie kołysze kartą
    var ostatniY = window.scrollY;
    window.addEventListener('scroll', function () {
      var dy = window.scrollY - ostatniY;
      ostatniY = window.scrollY;
      if (!samMoze(performance.now()) || cel !== null) return;
      if (srodek) podmuch = Math.max(-KOLYSANIE, Math.min(KOLYSANIE, podmuch + dy * 0.05));
      else v = Math.max(-420, Math.min(420, v + dy * 0.9));
    }, { passive: true });

    rusz();
  }

  document.querySelectorAll('[data-pasek-auto]').forEach(uruchom);
})();
