/* Hero — widok zza kierownicy: droga z Wawra na centrum o zachodzie słońca.

   Co się tu dzieje:
   - Drogę, pasy i latarnie rysujemy na <canvas> w prawdziwej perspektywie:
     oczy kierowcy 1,25 m nad jezdnią, prawy pas, 50 km/h, latarnie co 30 m.
   - Droga lekko skręca. Kierownica obraca się razem z zakrętem, a panorama
     Warszawy przesuwa się w bok, tak jak widać to z auta.
   - Gdy auto mija latarnię, po wnętrzu przechodzi światło.
   - Niebo, słońce i miasto malujemy raz, potem tylko je przesuwamy. Gdy
     strona się przewija, słońce zachodzi, a w oknach zapalają się światła.
   - Monitor (i telefon trzymany poziomo): animacja zajmuje cały nagłówek.
     Telefon i tablet trzymany pionowo: tłem są zdjęcia, przezroczyste
     i nierozciągnięte, u dołu wtopione w zachód słońca. Co ok. 7 s następne
     spokojnie przenika przez poprzednie; pobiera się dopiero przed zmianą,
     po jednym. O układzie decyduje CSS (.hero-foto w css/glowna.css).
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
  var foto = document.getElementById('hero-foto');
  var kierownica = hero.querySelector('.kierownica-obrot');
  var wskazowka = hero.querySelector('.zegar-wskazowka');
  var spokoj = window.matchMedia('(prefers-reduced-motion: reduce)');
  var bezRuchu = spokoj.matches; // w pętli tylko ta zmienna: odczyt .matches co klatkę gubi w Chrome zdarzenie „change”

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
  var zdjecia = false; // układ ze zdjęciami (telefon, tablet) czy sama animacja
  var tekstDo = 0; // prawy brzeg napisów: lewe latarnie gasną, zanim do nich dojdą
  var vx = 0; // punkt zbiegu
  var vy = 0;
  var f = 600; // ogniskowa w pikselach
  var niebo = null; // gradienty zależne od rozmiaru
  var jezdnia = null;
  var linia = null;
  var gasnie = 0; // telefon: na tylu pikselach od góry obraz przechodzi w przezroczysty
  var zanik = null;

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
  var cieple;
  var biale;
  var czerwone;
  function poswiaty() {
    cieple = poswiata(255, 190, 96);
    biale = poswiata(255, 240, 214);
    czerwone = poswiata(255, 58, 38);
  }
  poswiaty();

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
    zdjecia = !!foto && getComputedStyle(foto).display !== 'none';
    vx = p.left - r.left;
    vy = p.top - r.top;
    f = zdjecia ? 430 : Math.max(430, wysHero * 0.86);
    tekstDo = 0;
    if (!zdjecia) {
      var zakres = document.createRange();
      hero.querySelectorAll('h1, .hero-lead').forEach(function (el) {
        zakres.selectNodeContents(el);
        tekstDo = Math.max(tekstDo, zakres.getBoundingClientRect().right - r.left);
      });
    }
    plotno.width = Math.round(W * skala);
    plotno.height = Math.round(H * skala);
    ctx.setTransform(skala, 0, 0, skala, 0, 0);

    niebo = kolory(ctx.createLinearGradient(0, vy, 0, H), [
      [0, '#4a3324'], [0.05, '#2c2420'], [0.28, '#17181b'], [1, '#0d0f12'],
    ]);
    jezdnia = kolory(ctx.createLinearGradient(0, vy, 0, H), [
      [0, '#a86d33'], [0.05, '#54402e'], [0.2, '#29282b'], [0.6, '#1c1e23'], [1, '#16181c'],
    ]);
    linia = kolory(ctx.createLinearGradient(0, vy, 0, H), [
      [0, 'rgba(255,226,180,.75)'], [0.3, 'rgba(255,232,200,.42)'], [0.75, 'rgba(255,232,200,.2)'],
    ]);

    // Telefon: płótno jest tylko na dole, więc obraz gaśnie przy jego górnej krawędzi
    gasnie = parseFloat(getComputedStyle(plotno).getPropertyValue('--gasnie')) || 0;
    zanik = kolory(ctx.createLinearGradient(0, 0, 0, gasnie || 1), [[0, 'rgba(0,0,0,0)'], [1, '#000']]);
  }

  function kolory(gradient, lista) {
    lista.forEach(function (k) { gradient.addColorStop(k[0], k[1]); });
    return gradient;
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
    if (zdjecia) plama(cieple, vx, vy + 3, W * 0.42 + 160, 90, 0.34);
    else plama(cieple, vx, vy + 2, wysHero * 1.5, wysHero * 0.17, 0.42);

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

    // Auto z naprzeciwka co kilkanaście sekund; auto przed nami może je zasłonić
    var zAuto = 62 + 7 * Math.sin(droga / 210);
    var zNap = 330 - ((droga * 2) % 620);
    if (zNap > zAuto) naprzeciwko(zNap);
    autoPrzedNami(zAuto);
    if (zNap > 5 && zNap <= zAuto) naprzeciwko(zNap);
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

  /** Jedzie w bezpiecznym odstępie: ciemna sylwetka i czerwone światła. */
  function autoPrzedNami(z) {
    var s = skret(z);
    var m = f / z; // piksele na metr
    var x = ekranX(PAS, z, s);
    var y = ekranY(0, z);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b0c0f';
    ctx.beginPath();
    ctx.moveTo(x - 0.88 * m, y - 0.2 * m);
    ctx.lineTo(x - 0.9 * m, y - 0.86 * m);
    ctx.lineTo(x - 0.62 * m, y - 1.46 * m);
    ctx.lineTo(x + 0.62 * m, y - 1.46 * m);
    ctx.lineTo(x + 0.9 * m, y - 0.86 * m);
    ctx.lineTo(x + 0.88 * m, y - 0.2 * m);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 0.8 * m, y - 0.3 * m, 0.24 * m, 0.3 * m);
    ctx.fillRect(x + 0.56 * m, y - 0.3 * m, 0.24 * m, 0.3 * m);
    ctx.globalCompositeOperation = 'lighter';
    var lampka = Math.max(9, 1.5 * m);
    plama(czerwone, x - 0.62 * m, y - 0.75 * m, lampka, lampka, 0.9);
    plama(czerwone, x + 0.62 * m, y - 0.75 * m, lampka, lampka, 0.9);
    ctx.globalCompositeOperation = 'source-over';
  }

  /** Światła mijania na drugim pasie. */
  function naprzeciwko(z) {
    var s = skret(z);
    var refl = Math.max(9, (f * 1.5) / z);
    var moc = Math.min(0.95, 0.35 + 20 / z) * Math.min(1, (330 - z) / 60);
    ctx.globalCompositeOperation = 'lighter';
    plama(biale, ekranX(-PAS - 0.62, z, s), ekranY(0.65, z), refl, refl, moc);
    plama(biale, ekranX(-PAS + 0.62, z, s), ekranY(0.65, z), refl, refl, moc);
    ctx.globalCompositeOperation = 'source-over';
  }

  function latarnia(z, strona) {
    var s = skret(z);
    var m = f / z;
    var xSlup = ekranX(strona * 5.6, z, s);
    var xLampa = ekranX(strona * 4.1, z, s);
    var yDol = ekranY(0, z);
    var yLampa = ekranY(LAMPA, z);
    var grub = Math.max(0.7, 0.13 * m);
    var widac = Math.min(1, 130 / z) * Math.min(1, (z - 2.4) / 5);
    if (strona < 0 && tekstDo) widac *= Math.min(1, (xLampa - tekstDo - 12) / 110);
    if (zdjecia) widac *= Math.min(1, (z - 8) / 16); // lampa jest już nad płótnem, więc słup też niknie
    if (widac < 0.01) return;
    ctx.globalAlpha = widac;
    ctx.strokeStyle = '#0b0c0f';
    ctx.lineWidth = grub;
    ctx.beginPath();
    ctx.moveTo(xSlup, yDol);
    ctx.lineTo(xSlup, yLampa + 0.5 * m);
    ctx.quadraticCurveTo(xSlup, yLampa, xLampa, yLampa);
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    var blask = Math.max(6, 3.1 * m);
    plama(cieple, xLampa, yLampa + 0.1 * m, blask, blask, widac * 0.95);
    ctx.globalCompositeOperation = 'source-over';
    if (m > 9) { // z bliska widać oprawę lampy
      ctx.globalAlpha = widac;
      ctx.lineWidth = grub * 1.8;
      ctx.beginPath();
      ctx.moveTo(xLampa - strona * 0.35 * m, yLampa);
      ctx.lineTo(xLampa + strona * 0.55 * m, yLampa);
      ctx.stroke();
      ctx.fillStyle = '#ffe2b0';
      ctx.fillRect(xLampa - 0.28 * m, yLampa + grub * 0.75, 0.56 * m, grub * 0.4);
    }
  }

  /* ---- Daleki plan: niebo, słońce, chmury i miasto ------------------------
     Malowany raz na rozmiar okna. Na płótnie, a nie tłem w CSS, bo dodatki
     przyciemniające strony (np. Dark Reader) gasiłyby zachód słońca.
     Punkt (0, 0) to miejsce, w którym droga znika za horyzontem, a u to
     miara całego obrazu: miasto ma szerokość 2,6 u (--pan w CSS). */
  var ZAPAS = 130; // panorama przesuwa się przy skręcaniu, więc niebo wystaje poza okno
  var panorama = hero.querySelector('.hero-panorama');
  var warstwy = null;
  var miasto = null; // ścieżki z rysunku SVG i miejsca na okna
  var chmury = null;
  var ostatniUklad = '';
  var promien = 0; // słońca
  var horyzontY = 0; // gdzie na stronie jest horyzont

  function nowaWarstwa(nazwa) {
    var c = document.createElement('canvas');
    c.className = 'hero-warstwa hero-' + nazwa;
    dal.insertBefore(c, panorama);
    return c;
  }

  /** Ustawia płótno na prostokącie x, y, szer, wys liczonym od punktu zbiegu. */
  function rozloz(c, x, y, szer, wys, skala) {
    c.style.left = x + 'px';
    c.style.top = y + 'px';
    c.style.width = szer + 'px';
    c.style.height = wys + 'px';
    c.width = Math.max(1, Math.round(szer * skala));
    c.height = Math.max(1, Math.round(wys * skala));
    var x2d = c.getContext('2d');
    x2d.setTransform(skala, 0, 0, skala, -x * skala, -y * skala);
    return x2d;
  }

  /** Zawsze te same „losowe” liczby 0–1, żeby gwiazdy i okna nie skakały. */
  function losy(ziarno) {
    return function () {
      ziarno = (ziarno * 16807) % 2147483647;
      return ziarno / 2147483647;
    };
  }

  function szum() {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var x2d = c.getContext('2d');
    var piksele = x2d.createImageData(128, 128);
    var los = losy(5);
    for (var i = 0; i < piksele.data.length; i += 4) {
      piksele.data[i] = piksele.data[i + 1] = piksele.data[i + 2] = los() < 0.5 ? 0 : 255;
      piksele.data[i + 3] = los() * 5;
    }
    x2d.putImageData(piksele, 0, 0);
    return c;
  }

  function przygotujMiasto() {
    miasto = { blisko: [], dalej: [], okna: [] };
    panorama.querySelectorAll('path').forEach(function (p) {
      var kolor = p.getAttribute('fill') || p.parentNode.getAttribute('fill');
      miasto[/dal/.test(kolor) ? 'dalej' : 'blisko'].push(new Path2D(p.getAttribute('d')));
    });
    // Okna zapalane o zmroku: kratka punktów, które leżą całe na budynkach
    var c = document.createElement('canvas');
    c.width = 1600;
    c.height = 240;
    var x2d = c.getContext('2d', { willReadFrequently: true });
    miasto.blisko.forEach(function (d) { x2d.fill(d); });
    var punkty = x2d.getImageData(0, 0, 1600, 240).data;
    var pelny = function (x, y) { return punkty[(Math.round(y) * 1600 + Math.round(x)) * 4 + 3] > 250; };
    var los = losy(77);
    for (var x = 404; x < 1140; x += 3.2) {
      for (var y = 62; y < 224; y += 3.4) {
        if (los() < 0.17 && pelny(x - 2, y - 1.5) && pelny(x + 3.6, y - 1.5) && pelny(x - 2, y + 3.7) && pelny(x + 3.6, y + 3.7)) miasto.okna.push([x, y]);
      }
    }
  }

  function malujDal() {
    if (!W || !dal || !panorama || !window.Path2D) return;
    var h = hero.getBoundingClientRect();
    var p = znacznik.getBoundingClientRect();
    var zx = p.left - h.left;
    var zy = p.top - h.top;
    var k = panorama.getBoundingClientRect().width / 1600; // tyle pikseli ma jednostka rysunku miasta
    var skala = Math.min(window.devicePixelRatio || 1, 2);
    horyzontY = p.top + window.scrollY;
    var uklad = [h.width, zx, zy, k, skala, zdjecia].join();
    if (uklad === ostatniUklad) return;
    ostatniUklad = uklad;
    if (!warstwy) {
      warstwy = { niebo: nowaWarstwa('niebo'), slonce: nowaWarstwa('slonce'), noc: nowaWarstwa('noc'), miasto: nowaWarstwa('miasto'), okna: nowaWarstwa('okna') };
      przygotujMiasto();
      hero.classList.add('is-malowany');
    }
    var u = (k * 1600) / 2.6;
    var lewo = -zx - ZAPAS;
    var szer = h.width + 2 * ZAPAS;
    promien = u * 0.155;
    var ySl = -promien * 0.72;
    var c;

    if (zdjecia) {
      // Nad miastem łuna, wyżej coraz bardziej przezroczysta: prześwituje zdjęcie
      var gora = Math.min(zy, u * 1.15);
      c = rozloz(warstwy.niebo, lewo, -gora, szer, gora + 3, 1);
      c.fillStyle = kolory(c.createLinearGradient(0, -gora, 0, 0), [
        [0, 'rgba(60,42,72,0)'], [0.35, 'rgba(74,46,74,.28)'], [0.6, 'rgba(116,60,68,.62)'],
        [0.8, 'rgba(178,88,58,.88)'], [0.93, '#df8140'], [1, '#ffb65a'],
      ]);
      c.fillRect(lewo, -gora, szer, gora + 3);
    } else {
      // Od granatu nad głową do bursztynu na horyzoncie
      c = rozloz(warstwy.niebo, lewo, -zy, szer, zy + 3, Math.min(skala, 1.25));
      c.fillStyle = kolory(c.createLinearGradient(0, -zy, 0, 0), [
        [0, '#090d18'], [0.22, '#0f1628'], [0.42, '#1d2039'], [0.58, '#36294a'], [0.7, '#5b3548'],
        [0.81, '#944a3e'], [0.91, '#d57737'], [1, '#ffb65a'],
      ]);
      c.fillRect(lewo, -zy, szer, zy + 3);
      // Gwiazdy
      var los = losy(7);
      c.fillStyle = '#e8ecff';
      for (var i = 0; i < 150; i++) {
        var gx = lewo + los() * szer;
        var gy = los();
        var jasna = los();
        c.globalAlpha = (0.12 + 0.6 * jasna * jasna) * Math.pow(1 - gy, 1.6);
        c.beginPath();
        c.arc(gx, -zy + gy * zy * 0.55, 0.5 + 0.7 * jasna, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    // Im dalej od słońca, tym ciemniej, a wokół niego łuna
    c.globalCompositeOperation = zdjecia ? 'source-atop' : 'source-over';
    c.fillStyle = kolory(c.createRadialGradient(0, ySl, 0, 0, ySl, Math.max(h.width * 0.78, u * 1.05)), [
      [0, 'rgba(8,11,20,0)'], [0.34, 'rgba(8,11,20,.1)'], [0.62, 'rgba(8,11,20,.5)'], [1, 'rgba(8,11,20,.86)'],
    ]);
    c.fillRect(lewo, -zy, szer, zy + 3);
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = kolory(c.createRadialGradient(0, ySl, 0, 0, ySl, u * 0.92), [
      [0, 'rgba(255,158,70,.5)'], [0.2, 'rgba(255,150,64,.36)'], [0.42, 'rgba(255,146,64,.17)'], [0.68, 'rgba(230,120,70,.05)'], [1, 'rgba(200,100,70,0)'],
    ]);
    c.fillRect(lewo, -zy, szer, zy + 3);
    if (!zdjecia) {
      // Drobny szum: bez niego na dużym monitorze w ciemnym niebie widać smugi
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = c.createPattern(szum(), 'repeat');
      c.fillRect(lewo, -zy, szer, zy + 3);
    }

    // Słońce
    var pr = promien * 2.4;
    c = rozloz(warstwy.slonce, -pr, ySl - pr, pr * 2, pr * 2, skala);
    c.fillStyle = kolory(c.createRadialGradient(0, ySl, promien * 0.9, 0, ySl, pr), [
      [0, 'rgba(255,214,140,.75)'], [0.25, 'rgba(255,178,92,.32)'], [1, 'rgba(255,150,70,0)'],
    ]);
    c.fillRect(-pr, ySl - pr, pr * 2, pr * 2);
    c.fillStyle = kolory(c.createLinearGradient(0, ySl - promien, 0, ySl + promien), [[0, '#fff3d2'], [0.45, '#ffdc94'], [1, '#ffa94e']]);
    c.beginPath();
    c.arc(0, ySl, promien, 0, 7);
    c.fill();

    // Chmury: gotowy obrazek, tylko do animacji na cały nagłówek
    if (!zdjecia && !chmury) {
      chmury = new Image();
      chmury.className = 'hero-warstwa hero-chmury';
      chmury.alt = '';
      chmury.src = 'img/naglowek/chmury-o-zachodzie.webp';
      chmury.onload = function () { dal.insertBefore(chmury, warstwy.noc); };
    }
    if (chmury) {
      chmury.hidden = zdjecia; // tablet obrócony z powrotem do pionu
      var chWys = zy * 0.97;
      var chSzer = Math.max(chWys * 3.2, h.width * 1.2);
      chmury.style.width = chSzer + 'px';
      chmury.style.height = chWys + 'px';
      chmury.style.left = -chSzer / 2 + 'px';
      chmury.style.top = -chWys + 'px';
    }

    // Zmierzch: przykrywa niebo tym mocniej, im niżej jest słońce (zjazd())
    var wNoc = zdjecia ? u * 0.9 : zy;
    c = rozloz(warstwy.noc, lewo, -wNoc, szer, wNoc + 3, 0.25);
    c.fillStyle = kolory(c.createLinearGradient(0, -wNoc, 0, 0), [[0, 'rgba(7,9,20,0)'], [0.4, 'rgba(12,11,30,.8)'], [0.8, 'rgba(34,17,44,1)'], [1, 'rgba(74,31,46,1)']]);
    c.fillRect(lewo, -wNoc, szer, wNoc + 3);

    // Miasto: dalsze budynki toną w łunie, bliższe są ciemne, z jasnym brzegiem od strony słońca
    var mWys = 226 * k + 4;
    c = rozloz(warstwy.miasto, lewo, -mWys, szer, mWys + 3, skala);
    var budynki = function (ktore, kolor, dx) {
      c.save();
      c.translate(-800 * k + dx, -240 * k);
      c.scale(k, k);
      c.fillStyle = kolor;
      miasto[ktore].forEach(function (d) { c.fill(d); });
      c.restore();
    };
    budynki('dalej', kolory(c.createRadialGradient(800, 230, 0, 800, 230, 760), [[0, '#b3683a'], [0.3, '#83503d'], [0.62, '#473645'], [1, '#1c1f33']]), 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = kolory(c.createLinearGradient(0, -90 * k, 0, 0), [[0, 'rgba(255,150,70,0)'], [1, 'rgba(255,160,80,.34)']]);
    c.fillRect(lewo, -90 * k, szer, 90 * k);
    c.globalCompositeOperation = 'source-over';
    budynki('blisko', kolory(c.createRadialGradient(800, 200, 0, 800, 200, 620), [[0, '#ffcf8a'], [0.35, '#e08a48'], [0.8, '#4a3440'], [1, '#17181c']]), 0);
    var ciemne = kolory(c.createLinearGradient(0, 30, 0, 240), [[0, '#17161c'], [0.62, '#1a171b'], [1, '#2b1f1b']]);
    var brzeg = Math.max(0.8, 0.75 * k);
    [-1, 1].forEach(function (strona) {
      c.save();
      c.beginPath();
      if (strona < 0) c.rect(lewo, -mWys, brzeg - lewo, mWys + 3);
      else c.rect(-brzeg, -mWys, szer + lewo + brzeg, mWys + 3);
      c.clip();
      budynki('blisko', ciemne, strona * brzeg);
      c.restore();
    });
    // Ciepła mgiełka u stóp miasta
    c.globalCompositeOperation = 'source-atop';
    c.save();
    c.scale(1, 0.2);
    c.fillStyle = kolory(c.createRadialGradient(0, 0, 0, 0, 0, u * 0.62), [[0, 'rgba(255,150,80,.42)'], [0.5, 'rgba(255,140,80,.18)'], [1, 'rgba(255,130,80,0)']]);
    c.fillRect(lewo, -mWys * 5, szer, mWys * 5 + 15);
    c.restore();
    c.globalCompositeOperation = 'source-over';

    // Okna: część świeci od razu, reszta zapala się, gdy słońce zachodzi (zjazd())
    c.save();
    c.translate(-800 * k, -240 * k);
    c.scale(k, k);
    c.fillStyle = '#ffd27c';
    c.globalAlpha = 0.9;
    panorama.querySelectorAll('.pan-okna rect').forEach(function (o) {
      c.fillRect(+o.getAttribute('x'), +o.getAttribute('y'), 1.6, 2.2);
    });
    c.restore();
    c = rozloz(warstwy.okna, -400 * k, -mWys, 740 * k, mWys, skala);
    c.translate(-800 * k, -240 * k);
    c.scale(k, k);
    var ton = losy(11);
    miasto.okna.forEach(function (o) {
      c.globalAlpha = 0.45 + 0.5 * ton();
      c.fillStyle = ton() < 0.8 ? '#ffd27c' : '#ffe9c4';
      c.fillRect(o[0], o[1], 1.6, 2.2);
    });
    ostatniZachod = -1;
    zjazd();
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

  /* ---- Zdjęcia w tle nagłówka (telefon i tablet trzymany pionowo) --------- */
  var szablon = document.getElementById('hero-zdjecia');
  var kolejka = foto && szablon ? Array.prototype.slice.call(szablon.content.querySelectorAll('img')) : [];
  // Kopia pierwszego zdjęcia na koniec kolejki; w dokumencie szablonu się nie pobiera
  if (kolejka.length) kolejka.push(szablon.content.ownerDocument.importNode(foto.querySelector('img'), false));
  var nastepne = 0;
  var gotowe = null; // wczytany kadr, który czeka na swoją latarnię
  var pobieram = false;
  var zmiana = false;
  var latarnieOdZmiany = 0;

  function przygotuj() {
    if (!zdjecia || !kolejka.length || gotowe || pobieram || document.readyState !== 'complete') return;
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
    };
    // Nie wczytało się (np. brak internetu): przy kolejnej latarni pobierze się
    // następne, a to wróci w następnej kolejce
    var pech = function () { pobieram = false; };
    if (img.decode) img.decode().then(ok, pech);
    else { img.onload = ok; img.onerror = pech; }
  }

  /** Następne zdjęcie powoli przenika przez poprzednie, bez żadnych błysków. */
  function zmienZdjecie() {
    if (!zdjecia) return;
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
      stare.remove();
      wejscie.cancel();
      zmiana = false;
      przygotuj();
    };
  }

  /** Strona się przewija: zdjęcie zostaje trochę w tyle i gaśnie, a słońce
      zachodzi za miasto i w oknach zapalają się światła. */
  var ostatniZjazd = 0;
  var ostatniZachod = -1;
  function zjazd() {
    var y = bezRuchu ? 0 : window.scrollY; // „ogranicz animacje”: słońce stoi
    if (zdjecia) {
      var u = Math.min(Math.max(y / (wysHero * 0.75), 0), 1);
      if (Math.abs(u - ostatniZjazd) >= 0.002) {
        ostatniZjazd = u;
        foto.style.setProperty('--zjazd', u.toFixed(3));
        foto.style.transform = u ? 'translate3d(0,' + (u * 54).toFixed(1) + 'px,0)' : '';
      }
    }
    if (!warstwy) return;
    // Zachodzi od chwili, gdy horyzont jest dobrze widoczny, aż dojdzie prawie do górnej krawędzi
    var ekran = window.innerHeight;
    var start = Math.min(horyzontY, ekran * 0.8);
    var z = Math.min(Math.max((start - (horyzontY - y)) / Math.max(start - ekran * 0.14, 1), 0), 1);
    if (Math.abs(z - ostatniZachod) < 0.002) return;
    ostatniZachod = z;
    warstwy.slonce.style.transform = 'translate3d(0,' + (z * promien * 1.8).toFixed(1) + 'px,0)';
    warstwy.noc.style.opacity = (z * 0.68).toFixed(3);
    warstwy.okna.style.opacity = Math.min(z * 1.7, 1).toFixed(3);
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
    var dziala = widoczny && !document.hidden && !bezRuchu && !zatrzymane;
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
    if (btnStop) btnStop.hidden = bezRuchu;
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
  malujDal();
  rysuj();
  wnetrze();

  // Niebo i miasto malują się od nowa, gdy okno na chwilę przestanie zmieniać rozmiar
  var poRozmiarze = null;
  function noweOkno() {
    rozmiar();
    rysuj();
    clearTimeout(poRozmiarze);
    poRozmiarze = setTimeout(function () {
      malujDal();
      if (klatkaId !== null) przygotuj(); // np. obrócony tablet: teraz potrzebne są zdjęcia
    }, 90);
  }
  /* Przeglądarka zrestartowała grafikę (np. aktualizacja sterownika, telefon
     odzyskujący pamięć): płótna są puste, więc malujemy wszystko od nowa. */
  var poPowrocie = null;
  hero.addEventListener('contextrestored', function () {
    clearTimeout(poPowrocie);
    poPowrocie = setTimeout(function () {
      poswiaty();
      ostatniUklad = '';
      noweOkno();
    }, 120);
  }, true);
  if ('ResizeObserver' in window) new ResizeObserver(noweOkno).observe(hero);
  else window.addEventListener('resize', noweOkno);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(noweOkno); // napisy mają już swoją szerokość
  if ('IntersectionObserver' in window) {
    // Pod przyklejonym nagłówkiem (66 px) sceny już nie widać, więc staje
    new IntersectionObserver(function (w) { widoczny = w[0].isIntersecting; odswiez(); }, {
      rootMargin: '-68px 0px 0px 0px',
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', odswiez);
  window.addEventListener('load', function () { if (klatkaId !== null) przygotuj(); });
  if (spokoj.addEventListener) {
    spokoj.addEventListener('change', function () {
      bezRuchu = spokoj.matches;
      odswiez();
      zjazd();
    });
  }

  // Przewijanie dodaje trochę gazu, kursor lekko „rozgląda się” na boki
  var ostatniY = window.scrollY;
  window.addEventListener('scroll', function () {
    var d = Math.abs(window.scrollY - ostatniY);
    ostatniY = window.scrollY;
    if (klatkaId !== null) gaz = Math.min(gaz + d * 0.12, 16);
    else if (zatrzymane || zaWolno) zjazd(); // zdjęcie dalej gaśnie, a słońce zachodzi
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
