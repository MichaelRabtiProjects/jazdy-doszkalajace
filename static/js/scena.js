/* Hero — widok zza kierownicy: droga z Wawra na centrum o zachodzie słońca.

   Co się tu dzieje:
   - Drogę, pasy i latarnie rysujemy na <canvas> w prawdziwej perspektywie:
     oczy kierowcy 1,25 m nad jezdnią, prawy pas, 50 km/h, latarnie co 30 m.
   - Droga lekko skręca. Kierownica obraca się razem z zakrętem, a panorama
     Warszawy przesuwa się w bok, tak jak widać to z auta.
   - Gdy auto mija latarnię, po wnętrzu przechodzi światło.
   - Zdjęcia są tłem całego nagłówka: przezroczyste (--moc w css/glowna.css),
     u dołu wtapiają się w zachód słońca, a przy przewijaniu gasną. Twarze
     zostają nietknięte, a brzegi zdjęcia rozciągają się do krawędzi okna.
     Co ok. 7 s następne spokojnie przenika przez poprzednie; pobiera się
     dopiero przed zmianą, po jednym.
   - Gdy hero jest poza ekranem albo karta w tle, nic się nie liczy.
   - Telefon, który nie nadąża, dostaje mniej pikseli do narysowania.
   - „Ogranicz animacje” w systemie: jeden nieruchomy obraz.

   Czysty JavaScript, zero bibliotek. */

(function () {
  'use strict';

  var hero = document.getElementById('hero');
  var plotno = document.getElementById('hero-droga');
  var ctx = plotno && plotno.getContext && plotno.getContext('2d');
  if (!hero || !ctx) return;

  var znacznik = document.getElementById('hero-horyzont');
  var dal = hero.querySelector('.hero-dal');
  var kierownica = hero.querySelector('.kierownica-obrot');
  var wskazowka = hero.querySelector('.zegar-wskazowka');
  var spokoj = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- Świat w metrach ------------------------------------------------- */
  var OCZY = 1.25; // wysokość oczu kierowcy
  var PAS = 1.75; // środek prawego pasa od osi jezdni
  var BRZEG = 3.55; // krawędź jezdni
  var LATARNIE = 30; // odstęp latarni
  var LAMPA = 8.4; // wysokość lampy
  var DALEKO = 420;
  var KM50 = 50 / 3.6; // m/s

  /* ---- Ekran ------------------------------------------------------------ */
  var W = 0;
  var H = 0;
  var wysHero = 1;
  var vx = 0; // punkt zbiegu
  var vy = 0;
  var f = 600; // ogniskowa w pikselach
  var niebo = null; // gradienty zależne od rozmiaru
  var jezdnia = null;
  var linia = null;
  var gasnie = 0; // telefon: na tylu pikselach od góry obraz przechodzi w przezroczysty
  var zanik = null;
  var lampyOd = 0; // komputer: lampa zapalona powyżej tej wysokości jest już niewidoczna…
  var lampyDo = 0; // …a od tej w dół widać ją całą

  var droga = 40; // przejechane metry
  var predkosc = KM50;
  var gaz = 0; // dodatkowa prędkość od przewijania strony
  var ostatniaLatarnia = Math.floor(droga / LATARNIE);

  /* Gdy klatki się spóźniają, rysujemy mniej dokładnie. Jeśli to nic nie dało
     (np. telefon w trybie oszczędzania baterii sam trzyma 30 klatek), wracamy.
     Komputer, który nie nadąża nawet z najprostszym obrazem (np. bez karty
     graficznej), dostaje stojącą drogę, a zdjęcia dalej się zmieniają. */
  var JAKOSC = [1.75, 1.25, 1]; // pikseli płótna na piksel strony
  var stopien = 0;
  var zaWolno = false;
  var zegarZdjec = null;
  var pomiar = { klatek: 0, czas: 0, przedtem: 0, koniec: false };
  function pilnujPlynnosci(ms) {
    if (pomiar.koniec || ms > 250 || performance.now() < 3000) return;
    pomiar.czas += ms;
    if (++pomiar.klatek < 60) return;
    var srednio = pomiar.czas / pomiar.klatek;
    pomiar.klatek = 0;
    pomiar.czas = 0;
    if (srednio > 40 && Math.min(window.devicePixelRatio || 1, JAKOSC[stopien]) <= 1) {
      zaWolno = pomiar.koniec = true;
      odswiez();
      return;
    }
    if (pomiar.przedtem && srednio > pomiar.przedtem * 0.88) {
      stopien--;
      pomiar.koniec = true;
      rozmiar();
    } else if (srednio > 22 && stopien < JAKOSC.length - 1) {
      stopien++;
      pomiar.przedtem = srednio;
      rozmiar();
    } else if (pomiar.przedtem) {
      pomiar.koniec = true;
    }
  }

  /** Poświata narysowana raz, potem tylko skalowana — tańsza niż gradient co klatkę. */
  function poswiata(r, g, b) {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var x = c.getContext('2d');
    var gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',1)');
    gr.addColorStop(0.12, 'rgba(' + r + ',' + g + ',' + b + ',.55)');
    gr.addColorStop(0.4, 'rgba(' + r + ',' + g + ',' + b + ',.14)');
    gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 128, 128);
    return c;
  }
  var cieple = poswiata(255, 190, 96);
  var biale = poswiata(255, 240, 214);
  var czerwone = poswiata(255, 58, 38);

  /* Kierunek jazdy (w radianach) na danym metrze: dwie łagodne fale. */
  var A1 = 0.085, L1 = 96, A2 = 0.045, L2 = 41, P2 = 1.7;
  function kierunek(s) {
    return A1 * Math.sin(s / L1) + A2 * Math.sin(s / L2 + P2);
  }
  /** O ile metrów droga odchodzi w bok na odległości z (całka z różnicy kierunków). */
  function skret(z) {
    var s = droga;
    return (
      A1 * L1 * (Math.cos(s / L1) - Math.cos((s + z) / L1)) +
      A2 * L2 * (Math.cos(s / L2 + P2) - Math.cos((s + z) / L2 + P2)) -
      kierunek(s) * z
    );
  }
  function ekranX(x, z, s) {
    return vx + (f * (x - PAS + s)) / z;
  }
  function ekranY(y, z) {
    return vy + (f * (OCZY - y)) / z;
  }

  function rozmiar() {
    var r = plotno.getBoundingClientRect();
    var p = znacznik.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var skala = Math.min(window.devicePixelRatio || 1, JAKOSC[stopien]);
    W = r.width;
    H = r.height;
    wysHero = hero.offsetHeight;
    vx = p.left - r.left;
    vy = p.top - r.top;
    f = Math.max(430, Math.min(W * 0.5, 760));
    plotno.width = Math.round(W * skala);
    plotno.height = Math.round(H * skala);
    ctx.setTransform(skala, 0, 0, skala, 0, 0);

    niebo = ctx.createLinearGradient(0, vy, 0, H);
    niebo.addColorStop(0, '#3b2c22');
    niebo.addColorStop(0.06, '#27221f');
    niebo.addColorStop(0.3, '#15171a');
    niebo.addColorStop(1, '#0d0f12');
    jezdnia = ctx.createLinearGradient(0, vy, 0, H);
    jezdnia.addColorStop(0, '#8a5b2c');
    jezdnia.addColorStop(0.05, '#4a372a');
    jezdnia.addColorStop(0.2, '#26262a');
    jezdnia.addColorStop(0.6, '#1c1e23');
    jezdnia.addColorStop(1, '#16181c');
    linia = ctx.createLinearGradient(0, vy, 0, H);
    linia.addColorStop(0, 'rgba(255,226,180,.75)');
    linia.addColorStop(0.3, 'rgba(255,232,200,.42)');
    linia.addColorStop(0.75, 'rgba(255,232,200,.2)');

    // Telefon: obraz gaśnie przy górnej krawędzi płótna. Komputer: latarnia
    // znika, zanim jej lampa wejdzie na twarze (ułamki wysokości horyzontu).
    var styl = getComputedStyle(plotno);
    gasnie = parseFloat(styl.getPropertyValue('--gasnie')) || 0;
    lampyOd = (parseFloat(styl.getPropertyValue('--lampy-od')) || 0) * vy;
    lampyDo = (parseFloat(styl.getPropertyValue('--lampy-do')) || 0) * vy;
    zanik = ctx.createLinearGradient(0, 0, 0, gasnie || 1);
    zanik.addColorStop(0, 'rgba(0,0,0,0)');
    zanik.addColorStop(1, '#000');
  }

  /* Pas wzdłuż drogi między odległościami z0–z1 i bokami x0–x1. */
  function pas(x0, x1, z0, z1, kroki) {
    var i;
    var z;
    var s;
    ctx.beginPath();
    for (i = 0; i <= kroki; i++) {
      z = z0 * Math.pow(z1 / z0, i / kroki);
      s = skret(z);
      if (i) ctx.lineTo(ekranX(x0, z, s), ekranY(0, z));
      else ctx.moveTo(ekranX(x0, z, s), ekranY(0, z));
    }
    for (i = kroki; i >= 0; i--) {
      z = z0 * Math.pow(z1 / z0, i / kroki);
      s = skret(z);
      ctx.lineTo(ekranX(x1, z, s), ekranY(0, z));
    }
    ctx.closePath();
    ctx.fill();
  }

  function plama(obraz, x, y, szer, wys, moc) {
    if (moc <= 0.01) return;
    ctx.globalAlpha = Math.min(moc, 1);
    ctx.drawImage(obraz, x - szer / 2, y - wys / 2, szer, wys);
  }

  function rysuj() {
    if (!W) return;
    var blisko = (f * OCZY) / Math.max(H - vy, 60); // tyle metrów przed autem widać dół obrazu
    ctx.clearRect(0, 0, W, H);

    ctx.globalAlpha = 1;
    ctx.fillStyle = niebo;
    ctx.fillRect(0, vy, W, H - vy);
    ctx.fillStyle = jezdnia;
    pas(-BRZEG, BRZEG, blisko * 0.9, DALEKO, 46);

    // Linie krawędziowe (blisko auta gasną) i oś: kreska 4 m, przerwa 6 m
    ctx.fillStyle = linia;
    pas(-BRZEG + 0.22, -BRZEG + 0.34, blisko * 0.9, 170, 30);
    pas(BRZEG - 0.34, BRZEG - 0.22, blisko * 0.9, 170, 30);
    var z;
    for (z = 10 - (droga % 10); z < 210; z += 10) {
      var z0 = Math.max(z - 10, blisko * 0.9);
      var z1 = z - 6;
      if (z1 <= z0) continue;
      ctx.globalAlpha = Math.min(1, 46 / z0);
      ctx.fillStyle = '#f5a300';
      pas(-0.09, 0.09, z0, z1, 4);
    }

    /* Światła: dodajemy je do obrazu, zamiast zakrywać */
    ctx.globalCompositeOperation = 'lighter';
    plama(cieple, vx, vy + 3, W * 0.42 + 160, 90, 0.34);

    var nr = Math.floor(droga / LATARNIE);
    var i;
    for (i = 11; i >= 1; i--) {
      z = (nr + i) * LATARNIE - droga;
      if (z < 2.4) continue;
      var s = skret(z);
      var widac = Math.min(1, 80 / z) * Math.min(1, z / 5);
      // światło na jezdni pod latarnią
      plama(cieple, ekranX(0, z, s), ekranY(0, z), (f * 15) / z, (f * 2.6) / z, 0.2 * widac);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (i = 11; i >= 1; i--) {
      z = (nr + i) * LATARNIE - droga;
      if (z < 2.4) continue;
      latarnia(z, -1);
      latarnia(z, 1);
    }

    // Auto przed nami, w bezpiecznym odstępie
    ctx.globalCompositeOperation = 'lighter';
    var zAuto = 62 + 7 * Math.sin(droga / 210);
    var sAuto = skret(zAuto);
    var lampka = Math.max(7, (f * 0.95) / zAuto);
    plama(czerwone, ekranX(PAS - 0.62, zAuto, sAuto), ekranY(0.75, zAuto), lampka, lampka, 0.9);
    plama(czerwone, ekranX(PAS + 0.62, zAuto, sAuto), ekranY(0.75, zAuto), lampka, lampka, 0.9);

    // Auto z naprzeciwka: co kilkanaście sekund, światła mijania
    var zNap = 330 - ((droga * 2) % 620);
    if (zNap > 5) {
      var sNap = skret(zNap);
      var refl = Math.max(9, (f * 1.5) / zNap);
      var mocR = Math.min(0.95, 0.35 + 20 / zNap) * Math.min(1, (330 - zNap) / 60);
      plama(biale, ekranX(-PAS - 0.62, zNap, sNap), ekranY(0.65, zNap), refl, refl, mocR);
      plama(biale, ekranX(-PAS + 0.62, zNap, sNap), ekranY(0.65, zNap), refl, refl, mocR);
    }
    ctx.globalAlpha = 1;
    if (gasnie) {
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = zanik;
      ctx.beginPath();
      ctx.rect(0, 0, W, gasnie);
      ctx.save();
      ctx.clip();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function latarnia(z, strona) {
    var s = skret(z);
    var xSlup = ekranX(strona * 5.6, z, s);
    var xLampa = ekranX(strona * 4.1, z, s);
    var yDol = ekranY(0, z);
    var yLampa = ekranY(LAMPA, z);
    var grub = Math.max(0.7, (f * 0.13) / z);
    var widac = Math.min(1, 130 / z) * Math.min(1, (z - 2.4) / 5);
    if (lampyDo) widac *= Math.min(1, (yLampa - lampyOd) / (lampyDo - lampyOd));
    if (widac < 0.01) return;
    ctx.globalAlpha = widac;
    ctx.strokeStyle = '#0b0c0f';
    ctx.lineWidth = grub;
    ctx.beginPath();
    ctx.moveTo(xSlup, yDol);
    ctx.lineTo(xSlup, yLampa + (f * 0.5) / z);
    ctx.quadraticCurveTo(xSlup, yLampa, xLampa, yLampa);
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    var blask = Math.max(6, (f * 3.1) / z);
    plama(cieple, xLampa, yLampa, blask, blask, widac * 0.95);
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---- Wnętrze: kierownica, panorama, wskazówka ------------------------- */
  var mysz = 0; // -1…1, gdzie jest kursor
  var myszTeraz = 0;
  function wnetrze() {
    var k = kierunek(droga);
    var zakret = (kierunek(droga + 14) - k) * 400;
    myszTeraz += (mysz - myszTeraz) * 0.05;
    if (dal) dal.style.transform = 'translate3d(' + (-k * f * 0.8 - myszTeraz * 8).toFixed(2) + 'px,0,0)';
    if (kierownica) kierownica.style.transform = 'rotate(' + (zakret + myszTeraz * 5).toFixed(2) + 'deg)';
    if (wskazowka) wskazowka.style.transform = 'rotate(' + (Math.sin(droga / 37) * 1.4).toFixed(2) + 'deg)';
  }

  /* ---- Zdjęcia w tle nagłówka --------------------------------------------- */
  var foto = document.getElementById('hero-foto');
  var szablon = document.getElementById('hero-zdjecia');
  var kolejka = foto && szablon ? Array.prototype.slice.call(szablon.content.querySelectorAll('img')) : [];
  if (kolejka.length) kolejka.push(foto.querySelector('img').cloneNode());
  var nastepne = 0;
  var gotowe = null; // wczytany kadr, który czeka na swoją latarnię
  var pobieram = false;
  var zmiana = false;
  var latarnieOdZmiany = 0;

  /** Dzieli szerokość (albo wysokość) nagłówka na odcinki
      [ekran od, ekran do, zdjęcie od, zdjęcie do]. Między ułamkami a i b, czyli
      w ramce twarzy, zdjęcie ma prawdziwe proporcje. Jeśli dalej nie sięga
      krawędzi okna, rozciąga się: przy samej ramce wcale, im dalej, tym mocniej. */
  function odcinki(ekran, start, rozmiar, a, b) {
    var od = Math.max(start + a * rozmiar, 0);
    var doo = Math.min(start + b * rozmiar, ekran);
    var lista = [[od, doo, (od - start) / rozmiar, (doo - start) / rozmiar]];
    [-1, 1].forEach(function (strona) {
      var ulamek = strona < 0 ? a : b;
      var brzeg = start + ulamek * rozmiar;
      var trzeba = strona < 0 ? brzeg : ekran - brzeg;
      var jest = (strona < 0 ? a : 1 - b) * rozmiar;
      if (trzeba <= 0) return;
      var ile = jest >= trzeba ? 1 : Math.ceil(Math.min(Math.max(trzeba / 5, 40), 240));
      var c = (trzeba * jest) / (trzeba - jest);
      var t0 = 0;
      var z0 = 0;
      for (var i = 1; i <= ile; i++) {
        var t = trzeba * Math.pow(i / ile, 1.5);
        var z = ile === 1 ? t : t / (1 + t / c);
        if (strona < 0) lista.push([brzeg - t, brzeg - t0, ulamek - z / rozmiar, ulamek - z0 / rozmiar]);
        else lista.push([brzeg + t0, brzeg + t, ulamek + z0 / rozmiar, ulamek + z / rozmiar]);
        t0 = t;
        z0 = z;
      }
    });
    return lista;
  }

  /** Dół zdjęcia rozciągnięty w pionie (telefon) robi się pasiasty. Od miejsca
      „od” przechodzi więc w miękkie plamy tych samych kolorów. */
  function zmiekczDol(o2d, zrodlo, zTad, od) {
    var szer = o2d.canvas.width;
    var wys = o2d.canvas.height - od;
    var warstwa = null;
    // Dwa zmniejszenia uśredniają kolory, trzecie płótno rozciąga je z powrotem
    [[zrodlo, zTad, szer / 6, 40], [null, 0, 14, 7], [null, 0, szer / 3, wys / 3]].forEach(function (k) {
      var c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(k[2]));
      c.height = Math.max(1, Math.round(k[3]));
      var x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      var z = k[0] || warstwa;
      x.drawImage(z, 0, k[1], z.width, z.height - k[1], 0, 0, c.width, c.height);
      warstwa = c;
    });
    var w2d = warstwa.getContext('2d');
    var gr = w2d.createLinearGradient(0, 0, 0, warstwa.height);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(0.28, 'rgba(0,0,0,.92)');
    gr.addColorStop(0.42, '#000');
    w2d.globalCompositeOperation = 'destination-in';
    w2d.fillStyle = gr;
    w2d.fillRect(0, 0, warstwa.width, warstwa.height);
    o2d.drawImage(warstwa, 0, od, szer, wys);
  }

  /** Rysuje zdjęcie na cały nagłówek. Miejsce i wielkość twarzy wylicza CSS
      (.hero-kadr img), tutaj dochodzi tylko reszta kadru aż do krawędzi. */
  var pomocnicze = document.createElement('canvas');
  function wypelnij(kadr) {
    var img = kadr.querySelector('img');
    var szer = foto.clientWidth;
    var wys = foto.clientHeight;
    if (!img || !img.complete || !img.naturalWidth || !szer || !wys) return; // complete: nie rysuj wczytanego w połowie
    var skala = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, (1.2 * img.naturalWidth) / img.offsetWidth)); // więcej pikseli, niż ma zdjęcie, nic by nie dało
    var uklad = [szer, wys, img.offsetLeft, img.offsetTop, img.offsetWidth, skala].join();
    if (kadr.getAttribute('data-uklad') === uklad) return; // nic się nie zmieniło
    kadr.setAttribute('data-uklad', uklad);
    var styl = getComputedStyle(img);
    var liczba = function (nazwa, brak) {
      var v = parseFloat(styl.getPropertyValue(nazwa));
      return isNaN(v) ? brak : v;
    };
    var nw = img.naturalWidth;
    var nh = img.naturalHeight;
    var y1 = liczba('--y1', 1);
    var lewa = Math.max(liczba('--xl', liczba('--x0', 0)), 0.015); // odtąd w lewo zdjęcie może się rozciągać
    var poziomo = odcinki(szer, img.offsetLeft, img.offsetWidth, lewa, Math.min(liczba('--x1', 1), 0.985));
    var pionowo = odcinki(wys, img.offsetTop, img.offsetHeight, Math.max(liczba('--y0', 0), 0.015), Math.min(y1 + (1 - y1) * 0.3, 0.985));
    var gora = 1; // widoczna część zdjęcia
    var dol = 0;
    pionowo.forEach(function (o) { gora = Math.min(gora, o[2]); dol = Math.max(dol, o[3]); });

    var obraz = kadr.querySelector('canvas') || document.createElement('canvas');
    obraz.width = Math.round(szer * skala);
    obraz.height = Math.round(wys * skala);
    var o2d = obraz.getContext('2d');
    var rozciagaj = pionowo.length > 3; // w pionie też czegoś brakuje: rysujemy na dwa razy
    var p2d = o2d;
    var pWys = obraz.height;
    if (rozciagaj) {
      pomocnicze.width = obraz.width;
      pomocnicze.height = pWys = Math.max(1, Math.round((dol - gora) * img.offsetHeight * skala));
      p2d = pomocnicze.getContext('2d');
    }
    o2d.imageSmoothingQuality = p2d.imageSmoothingQuality = 'high';
    // Pasek co najmniej 0,4 px, ale nigdy za krawędzią zdjęcia (tam nic nie ma)
    poziomo.forEach(function (o) {
      var ile = Math.max((o[3] - o[2]) * nw, 0.4);
      p2d.drawImage(img, Math.min(o[2] * nw, nw - ile), gora * nh, ile, (dol - gora) * nh,
        o[0] * skala - 0.5, 0, (o[1] - o[0]) * skala + 1, pWys);
    });
    if (rozciagaj) {
      pionowo.forEach(function (o) {
        var ile = Math.max(((o[3] - o[2]) / (dol - gora)) * pWys, 0.4);
        o2d.drawImage(pomocnicze, 0, Math.min(((o[2] - gora) / (dol - gora)) * pWys, pWys - ile), obraz.width, ile,
          0, o[0] * skala - 0.5, obraz.width, (o[1] - o[0]) * skala + 1);
      });
      var ramka = pionowo[0]; // do jej dolnej krawędzi zdjęcie jest w ogóle nierozciągnięte
      zmiekczDol(o2d, pomocnicze, ((ramka[3] - gora) / (dol - gora)) * pWys, ramka[1] * skala);
      pomocnicze.width = pomocnicze.height = 0; // od razu oddaje pamięć
    }

    // --plama: x y promień; przygasza kawałek zdjęcia (np. cudzą tablicę rejestracyjną)
    var plamka = styl.getPropertyValue('--plama').trim().split(/\s+/).map(Number);
    if (plamka.length === 3) {
      var px = (img.offsetLeft + plamka[0] * img.offsetWidth) * skala;
      var py = (img.offsetTop + plamka[1] * img.offsetHeight) * skala;
      var cien = o2d.createRadialGradient(px, py, 0, px, py, plamka[2] * img.offsetWidth * skala);
      cien.addColorStop(0.5, 'rgba(12,14,18,.92)');
      cien.addColorStop(1, 'rgba(12,14,18,0)');
      o2d.fillStyle = cien;
      o2d.fillRect(0, 0, obraz.width, obraz.height);
    }

    // Jasność (--j) i rozpłynięcie się w zachodzie słońca u dołu
    var j = liczba('--j', 1);
    if (j > 1) {
      o2d.globalCompositeOperation = 'lighter';
      o2d.globalAlpha = j - 1;
      o2d.drawImage(obraz, 0, 0);
      o2d.globalAlpha = 1;
    } else if (j < 1) {
      o2d.fillStyle = 'rgba(0,0,0,' + (1 - j) + ')';
      o2d.fillRect(0, 0, obraz.width, obraz.height);
    }
    var od = liczba('--gasnie-od', 0.6);
    var gr = o2d.createLinearGradient(0, 0, 0, obraz.height);
    gr.addColorStop(od, '#000');
    gr.addColorStop(od + (1 - od) * 0.5, 'rgba(0,0,0,.5)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    o2d.globalCompositeOperation = 'destination-in';
    o2d.fillStyle = gr;
    o2d.fillRect(0, 0, obraz.width, obraz.height);
    // --lewa: ile zdjęcia zostaje przy lewej krawędzi okna (np. gdy wchodzi tam ręka)
    var brzegLewy = Math.max(img.offsetLeft + lewa * img.offsetWidth, 0) * skala;
    if (brzegLewy > 1 && liczba('--lewa', 1) < 1) {
      gr = o2d.createLinearGradient(0, 0, brzegLewy, 0);
      gr.addColorStop(0.4, 'rgba(0,0,0,' + liczba('--lewa', 1) + ')');
      gr.addColorStop(1, '#000');
      o2d.fillStyle = gr;
      o2d.fillRect(0, 0, obraz.width, obraz.height);
    }
    if (!obraz.parentNode) kadr.appendChild(obraz);
    // Obraz dopiero się pojawia (pierwsze zdjęcie)? Wtedy <img> pod nim jeszcze zostaje
    if (!obraz.getAnimations || !obraz.getAnimations().length) kadr.classList.add('is-caly');
  }

  function przygotuj() {
    if (!kolejka.length || gotowe || pobieram || document.readyState !== 'complete') return;
    pobieram = true;
    // importNode, nie cloneNode: zdjęcia w <template> należą do osobnego,
    // „uśpionego” dokumentu i kopia zrobiona w nim nigdy by się nie pobrała
    var img = document.importNode(kolejka[nastepne], false);
    nastepne = (nastepne + 1) % kolejka.length;
    var ok = function () {
      pobieram = false;
      gotowe = document.createElement('div');
      gotowe.className = 'hero-kadr is-czeka';
      gotowe.appendChild(img);
      foto.appendChild(gotowe);
      wypelnij(gotowe);
    };
    // Nie wczytało się (np. brak internetu): przy kolejnej latarni pobierze się
    // następne, a to wróci w następnej kolejce
    var pech = function () { pobieram = false; };
    if (img.decode) img.decode().then(ok, pech);
    else { img.onload = ok; img.onerror = pech; }
  }

  /** Następne zdjęcie powoli przenika przez poprzednie, bez żadnych błysków. */
  function zmienZdjecie() {
    if (!gotowe) return przygotuj();
    if (zmiana || !foto.animate) return;
    zmiana = true;
    latarnieOdZmiany = 0;
    var stare = foto.querySelector('.hero-kadr');
    var nowe = gotowe;
    gotowe = null;
    nowe.classList.remove('is-czeka');
    var opcje = { duration: 1900, easing: 'ease-in-out', fill: 'both' };
    // Poprzednie gaśnie z małym opóźnieniem, żeby w połowie nie zrobiło się ciemno
    stare.animate([{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], opcje);
    var wejscie = nowe.animate([{ opacity: 0 }, { opacity: 1 }], opcje);
    wejscie.onfinish = function () {
      var obraz = stare.querySelector('canvas');
      if (obraz) obraz.width = 0; // telefon od razu odzyskuje pamięć
      stare.remove();
      wejscie.cancel();
      zmiana = false;
      przygotuj();
    };
  }

  /** Strona się przewija: zdjęcie zostaje trochę w tyle i gaśnie do zera. */
  var ostatniZjazd = 0;
  function zjazd() {
    if (!foto) return;
    var u = Math.min(Math.max(window.scrollY / (wysHero * 0.75), 0), 1);
    if (Math.abs(u - ostatniZjazd) < 0.002) return;
    ostatniZjazd = u;
    foto.style.setProperty('--zjazd', u.toFixed(3));
    foto.style.transform = u ? 'translate3d(0,' + (u * 54).toFixed(1) + 'px,0)' : '';
  }

  var blyski = Array.prototype.slice.call(hero.querySelectorAll('.blysk'));
  function minelismyLatarnie() {
    blyski.forEach(function (b, i) {
      if (b.animate) b.animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 900, delay: i * 60, easing: 'ease-out' });
    });
    if (++latarnieOdZmiany >= 4) zmienZdjecie(); // ok. 7 s; zdjęcie jeszcze się pobiera? przy następnej
  }

  /* ---- Pętla ------------------------------------------------------------- */
  var klatkaId = null;
  var poprzednia = 0;
  var widoczny = true;
  var zatrzymane = false; // przycisk w rogu sceny

  function klatka(czas) {
    klatkaId = requestAnimationFrame(klatka);
    var dt = Math.min((czas - poprzednia) / 1000, 0.05);
    pilnujPlynnosci(czas - poprzednia);
    poprzednia = czas;
    if (dt <= 0 || klatkaId === null) return;
    gaz *= Math.exp(-dt * 2.2);
    predkosc += (KM50 + gaz - predkosc) * (1 - Math.exp(-dt * 5));
    droga += predkosc * dt;
    var nr = Math.floor((droga + 3) / LATARNIE);
    if (nr !== ostatniaLatarnia) {
      ostatniaLatarnia = nr;
      minelismyLatarnie();
    }
    rysuj();
    wnetrze();
    zjazd();
  }

  function odswiez() {
    var dziala = widoczny && !document.hidden && !spokoj.matches && !zatrzymane;
    var jedzie = dziala && !zaWolno;
    clearInterval(zegarZdjec);
    if (dziala && zaWolno) {
      przygotuj();
      zegarZdjec = setInterval(zmienZdjecie, 8600);
    }
    if (jedzie && klatkaId === null) {
      poprzednia = performance.now();
      klatkaId = requestAnimationFrame(klatka);
      przygotuj();
    } else if (!jedzie && klatkaId !== null) {
      cancelAnimationFrame(klatkaId);
      klatkaId = null;
    }
    hero.classList.toggle('is-jedzie', jedzie);
    if (btnStop) btnStop.hidden = spokoj.matches;
  }

  var btnStop = document.getElementById('hero-stop');
  if (btnStop) {
    btnStop.addEventListener('click', function () {
      zatrzymane = !zatrzymane;
      btnStop.setAttribute('aria-pressed', String(zatrzymane));
      odswiez();
    });
  }

  rozmiar();
  rysuj();
  wnetrze();

  // Pierwsze zdjęcie: najpierw zwykły <img>, potem płynnie rozchodzi się na boki
  function wypelnijWszystkie() {
    if (foto) Array.prototype.forEach.call(foto.querySelectorAll('.hero-kadr'), wypelnij);
  }
  function pierwszeZdjecie() {
    wypelnijWszystkie();
    var kadr = foto.querySelector('.is-caly');
    if (!kadr || !kadr.animate || spokoj.matches) return;
    kadr.classList.remove('is-caly'); // <img> zostaje pod spodem, aż obraz pojawi się cały
    kadr.querySelector('canvas').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' })
      .onfinish = function () { kadr.classList.add('is-caly'); };
  }
  var pierwsze = foto && foto.querySelector('img');
  if (pierwsze && pierwsze.complete && pierwsze.naturalWidth) pierwszeZdjecie();
  else if (pierwsze) pierwsze.addEventListener('load', pierwszeZdjecie, { once: true });

  // Zdjęcie rysuje się od nowa dopiero, gdy okno przestanie zmieniać rozmiar
  var poRozmiarze = null;
  function noweOkno() {
    rozmiar();
    rysuj();
    clearTimeout(poRozmiarze);
    poRozmiarze = setTimeout(wypelnijWszystkie, 140);
  }
  if ('ResizeObserver' in window) {
    var straznik = new ResizeObserver(noweOkno);
    straznik.observe(plotno);
    if (foto) straznik.observe(foto);
  } else {
    window.addEventListener('resize', noweOkno);
  }
  if ('IntersectionObserver' in window) {
    // Pod przyklejonym nagłówkiem (66 px) sceny już nie widać, więc staje
    new IntersectionObserver(function (w) { widoczny = w[0].isIntersecting; odswiez(); }, {
      rootMargin: '-68px 0px 0px 0px',
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', odswiez);
  window.addEventListener('load', function () { if (klatkaId !== null) przygotuj(); });
  if (spokoj.addEventListener) spokoj.addEventListener('change', odswiez);

  // Przewijanie dodaje trochę gazu, kursor lekko „rozgląda się” na boki
  var ostatniY = window.scrollY;
  window.addEventListener('scroll', function () {
    var d = Math.abs(window.scrollY - ostatniY);
    ostatniY = window.scrollY;
    if (klatkaId !== null) gaz = Math.min(gaz + d * 0.12, 16);
    else if (zatrzymane || zaWolno) zjazd(); // zdjęcie w tle dalej gaśnie przy przewijaniu
  }, { passive: true });
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    hero.addEventListener('pointermove', function (e) {
      mysz = (e.clientX / window.innerWidth) * 2 - 1;
      hero.style.setProperty('--mx', mysz.toFixed(3));
      hero.style.setProperty('--my', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
    }, { passive: true });
  }

  odswiez();
})();
