/* Podgląd na cały ekran — zdjęcia, filmy i opinie.

   - Zdjęcie wyrasta ze swojej miniatury, a przy zamykaniu do niej wraca
     (pasek w tle podjeżdża do karty, na której skończyło się oglądanie).
   - Telefon: palcem w bok = następne, w dół = zamknij, dwa palce = zoom.
   - Klawiatura: strzałki i Esc. <dialog> sam pilnuje fokusu.
   - Film powstaje dopiero po otwarciu, więc wejście na stronę nie pobiera
     ani bajta wideo. Obok otwartego zdjęcia czekają tylko dwa sąsiednie.

   Każdy element [data-full] w [data-lightbox-group] otwiera podgląd.
   Czysty JavaScript, zero bibliotek. */

(function () {
  'use strict';

  var okno = document.getElementById('lightbox');
  var scena = document.getElementById('podglad-scena');
  if (!okno || !scena || !okno.showModal) return;

  var licznik = document.getElementById('podglad-licznik');
  var btnZamknij = document.getElementById('lightbox-close');
  var btnPrev = document.getElementById('lightbox-prev');
  var btnNext = document.getElementById('lightbox-next');
  var spokoj = window.matchMedia('(prefers-reduced-motion: reduce)');

  var ODSTEP = 28; // przerwa między zdjęciami przy przesuwaniu
  var JAZDA = 'cubic-bezier(.22,.8,.24,1)';

  var karty = []; // elementy [data-full] z otwartej grupy
  var nr = 0;
  var zPodpisem = false;
  var slajdy = {}; // numer karty -> <figure>
  var przesuw = 0; // o ile piksele całość jest przesunięta w bok
  var zajete = false; // trwa animacja otwarcia albo zamknięcia
  var otwarty = false;

  /* ---- Slajdy ----------------------------------------------------------- */

  function miniatura(karta) {
    return karta.querySelector('img');
  }

  /** Rozmiar na ekranie liczymy sami: znamy proporcje, zanim plik się pobierze. */
  function rozmiar(figura) {
    var el = figura.querySelector('img, video');
    var styl = getComputedStyle(figura);
    var podpis = figura.querySelector('figcaption');
    var szer = figura.clientWidth - parseFloat(styl.paddingLeft) - parseFloat(styl.paddingRight);
    var wys = figura.clientHeight - parseFloat(styl.paddingTop) - parseFloat(styl.paddingBottom) -
      (podpis ? podpis.offsetHeight + 16 : 0);
    var prop = figura.prop || 0.75;
    var w = Math.min(szer, wys * prop, figura.najszersza);
    el.style.width = Math.round(w) + 'px';
    el.style.height = Math.round(w / prop) + 'px';
  }

  function zrobSlajd(i) {
    var karta = karty[i];
    var mini = miniatura(karta);
    var figura = document.createElement('figure');
    figura.className = 'podglad-slajd' + (zPodpisem ? ' is-opinia' : '');
    figura.prop = mini.getAttribute('width') / mini.getAttribute('height') || 0.75;
    figura.najszersza = zPodpisem ? 600 : 1200;

    if (karta.dataset.type === 'video') {
      var film = document.createElement('video');
      film.controls = true;
      film.playsInline = true;
      film.preload = 'none';
      film.poster = karta.dataset.poster || mini.src;
      film.src = karta.dataset.full;
      film.setAttribute('aria-label', karta.dataset.caption || '');
      figura.appendChild(film);
    } else {
      var img = document.createElement('img');
      img.alt = mini.alt || karta.dataset.caption || '';
      img.draggable = false;
      // Miniatura już jest wczytana, więc coś widać od razu; duże zdjęcie
      // podmieniamy dopiero, gdy jest gotowe.
      img.src = mini.currentSrc || mini.src;
      var duze = new Image();
      duze.src = karta.dataset.full;
      if (duze.src !== img.src) {
        (duze.decode ? duze.decode() : Promise.reject()).then(function () { img.src = duze.src; }, function () {
          duze.onload = function () { img.src = duze.src; };
        });
      }
      figura.appendChild(img);
    }
    if (zPodpisem && karta.dataset.caption) {
      var podpis = document.createElement('figcaption');
      podpis.textContent = karta.dataset.caption;
      figura.appendChild(podpis);
    }
    scena.appendChild(figura);
    rozmiar(figura);
    return figura;
  }

  function obok(o) {
    return (nr + o + karty.length) % karty.length;
  }

  /** Zostają tylko: poprzedni, obecny i następny slajd. */
  function ustawSlajdy() {
    var potrzebne = {};
    [0, 1, -1].forEach(function (o) {
      if (o && karty.length < 2) return;
      if (o === -1 && karty.length < 3) return;
      potrzebne[obok(o)] = o;
    });
    Object.keys(slajdy).forEach(function (i) {
      if (!(i in potrzebne)) {
        slajdy[i].remove();
        delete slajdy[i];
      }
    });
    Object.keys(potrzebne).forEach(function (i) {
      if (!slajdy[i]) slajdy[i] = zrobSlajd(Number(i));
      slajdy[i].miejsce = potrzebne[i];
      slajdy[i].inert = potrzebne[i] !== 0;
      var film = slajdy[i].querySelector('video');
      if (film && potrzebne[i] !== 0) film.pause();
    });
    licznik.textContent = nr + 1 + ' / ' + karty.length;
    btnPrev.hidden = btnNext.hidden = karty.length < 2;
    rozstaw();
  }

  function rozstaw() {
    var w = scena.clientWidth + ODSTEP;
    Object.keys(slajdy).forEach(function (i) {
      slajdy[i].style.transform = 'translate3d(' + (slajdy[i].miejsce * w + przesuw).toFixed(1) + 'px,0,0)';
    });
  }

  function graj() {
    var film = slajdy[nr] && slajdy[nr].querySelector('video');
    if (!film) return;
    var p = film.play();
    if (p && p.catch) p.catch(function () { /* przeglądarka czeka na klik w film */ });
  }

  /* ---- Następne i poprzednie --------------------------------------------- */

  var jazda = null; // animacja przesuwania: {od, start, czas}
  function dojedz(od, predkosc) {
    przesuw = od;
    rozstaw();
    if (spokoj.matches) {
      przesuw = 0;
      rozstaw();
      graj();
      return;
    }
    var czas = Math.max(240, Math.min(460, 460 - Math.abs(predkosc || 0) * 90));
    var ta = { od: od, start: performance.now(), czas: czas };
    jazda = ta;
    requestAnimationFrame(function krok(t) {
      if (jazda !== ta) return;
      var u = Math.min(Math.max((t - ta.start) / ta.czas, 0), 1);
      przesuw = ta.od * Math.pow(1 - u, 3.4);
      rozstaw();
      if (u < 1) requestAnimationFrame(krok);
      else {
        przesuw = 0;
        jazda = null;
        rozstaw();
        graj();
      }
    });
  }

  function dalej(kierunek, predkosc) {
    if (zajete || karty.length < 2) return;
    var w = scena.clientWidth + ODSTEP;
    nr = obok(kierunek);
    ustawSlajdy();
    dojedz(Math.max(-w * 1.5, Math.min(w * 1.5, przesuw + kierunek * w)), predkosc);
  }

  /* ---- Otwieranie i zamykanie --------------------------------------------- */

  function tlo(od, dokad, czas) {
    if (spokoj.matches || !okno.animate) return;
    try {
      okno.animate([{ opacity: od }, { opacity: dokad }], { duration: czas, easing: 'ease-out', pseudoElement: '::before', fill: 'forwards' });
    } catch (e) { /* przeglądarka bez animacji pseudoelementów: tło bez przejścia */ }
    [licznik, btnZamknij, btnPrev, btnNext].forEach(function (el) {
      el.animate([{ opacity: od }, { opacity: dokad }], { duration: czas, easing: 'ease-out', fill: 'forwards' });
    });
  }

  function naEkranie(r) {
    return r.width > 0 && r.right > 0 && r.left < window.innerWidth && r.bottom > 0 && r.top < window.innerHeight;
  }

  /** Klatka, w której duże zdjęcie leży dokładnie na miniaturze. */
  function zMiniatury(el, karta) {
    var a = karta.getBoundingClientRect();
    var b = el.getBoundingClientRect();
    if (!naEkranie(a) || !b.width) return null;
    var skala = a.width / b.width;
    return {
      transform: 'translate(' + (a.left + a.width / 2 - b.left - b.width / 2).toFixed(1) + 'px,' +
        (a.top + a.height / 2 - b.top - b.height / 2).toFixed(1) + 'px) scale(' + skala.toFixed(4) + ')',
      borderRadius: (20 / skala).toFixed(1) + 'px',
    };
  }

  function otworz(grupa, karta) {
    karty = Array.prototype.filter.call(grupa.querySelectorAll('[data-full]'), function (el) { return !el.hidden; });
    nr = Math.max(karty.indexOf(karta), 0);
    // W galerii podpis jest zbędny (zdjęcie mówi samo za siebie), przy
    // opiniach pomaga: to zrzuty z Google i Messengera.
    zPodpisem = grupa.dataset.lightboxGroup !== 'galeria';
    przesuw = 0;
    otwarty = true;
    document.documentElement.classList.add('podglad-otwarty');
    document.dispatchEvent(new CustomEvent('jd:podglad', { detail: { otwarty: true } }));
    okno.showModal();
    ustawSlajdy();
    btnZamknij.focus({ preventScroll: true });

    var el = slajdy[nr].querySelector('img, video');
    var start = spokoj.matches || !el.animate ? null : zMiniatury(el, karta);
    tlo(0, 1, 320);
    if (!start) {
      graj();
      return;
    }
    zajete = true;
    karta.style.visibility = 'hidden';
    el.animate([start, { transform: 'none', borderRadius: '16px' }], { duration: 460, easing: JAZDA }).onfinish = function () {
      if (!otwarty) return;
      zajete = false;
      karta.style.visibility = '';
      graj();
    };
  }

  /** Sprząta po zamknięciu, także wtedy, gdy okno zamknęła sama przeglądarka. */
  function posprzataj() {
    if (!otwarty) return;
    otwarty = false;
    jazda = null;
    chwyt = null;
    Object.keys(slajdy).forEach(function (i) { slajdy[i].remove(); });
    slajdy = {};
    karty.forEach(function (k) { k.style.visibility = ''; });
    if (okno.open) okno.close();
    if (okno.getAnimations) okno.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
    okno.style.removeProperty('--tlo');
    document.documentElement.classList.remove('podglad-otwarty');
    document.dispatchEvent(new CustomEvent('jd:podglad', { detail: { otwarty: false } }));
    karty[nr].focus({ preventScroll: true });
    zajete = false;
  }

  function zamknij() {
    if (zajete || !otwarty) return;
    zajete = true;
    jazda = null;
    var karta = karty[nr];
    var figura = slajdy[nr];
    var el = figura.querySelector('img, video');
    if (el.pause) el.pause();
    karta.dispatchEvent(new CustomEvent('jd:pasek-pokaz', { bubbles: true }));

    if (spokoj.matches || !el.animate) {
      posprzataj();
      return;
    }
    // Zdjęcie mogło już zostać odciągnięte palcem w dół: startujemy stamtąd
    var odKad = el.style.transform || 'none';
    el.style.transform = '';
    var dokad = zMiniatury(el, karta) || { transform: 'translateY(60px) scale(.86)', opacity: 0 };
    if (!dokad.opacity && dokad.opacity !== 0) karta.style.visibility = 'hidden';
    var podpis = figura.querySelector('figcaption');
    if (podpis) podpis.style.visibility = 'hidden';
    tlo(Number(okno.style.getPropertyValue('--tlo') || 1), 0, 300);
    okno.style.removeProperty('--tlo');
    el.animate([{ transform: odKad, borderRadius: '16px', opacity: 1 }, Object.assign({ opacity: 1 }, dokad)], {
      duration: 380, easing: JAZDA, fill: 'forwards',
    }).onfinish = posprzataj;
  }

  /* ---- Palec i mysz ------------------------------------------------------- */

  var chwyt = null;
  var powiekszone = function () {
    return window.visualViewport && window.visualViewport.scale > 1.02;
  };
  if (window.visualViewport) {
    // Zdjęcie powiększone dwoma palcami przesuwa przeglądarka, nie my
    window.visualViewport.addEventListener('resize', function () {
      scena.style.touchAction = powiekszone() ? 'auto' : '';
    });
  }

  scena.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || zajete || powiekszone()) return;
    if (chwyt) {
      // Drugi palec: to zoom, oddajemy sterowanie
      chwyt = null;
      dojedz(przesuw, 0);
      return;
    }
    // Dolna część filmu to jego własne przyciski i suwak
    var film = e.target.closest('video');
    if (film) {
      var r = film.getBoundingClientRect();
      if (e.pointerType === 'mouse' || e.clientY > r.bottom - 76) return;
    }
    jazda = null;
    chwyt = { id: e.pointerId, x0: e.clientX - przesuw, y0: e.clientY, os: przesuw ? 'x' : null, probki: [], cel: e.target };
  });

  scena.addEventListener('pointermove', function (e) {
    if (!chwyt || e.pointerId !== chwyt.id) return;
    var dx = e.clientX - chwyt.x0;
    var dy = e.clientY - chwyt.y0;
    if (!chwyt.os) {
      if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
      chwyt.os = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      try { scena.setPointerCapture(e.pointerId); } catch (err) { /* wskaźnik już puszczony */ }
    }
    var gdzie = chwyt.os === 'x' ? e.clientX : e.clientY;
    chwyt.probki.push([e.timeStamp, gdzie]);
    while (chwyt.probki.length > 2 && e.timeStamp - chwyt.probki[0][0] > 90) chwyt.probki.shift();
    if (chwyt.os === 'x') {
      przesuw = karty.length > 1 ? dx : dx * 0.3;
      rozstaw();
    } else {
      var u = Math.min(Math.max(dy, 0) / (scena.clientHeight * 0.6), 1);
      var el = slajdy[nr].querySelector('img, video');
      el.style.transform = 'translate(' + (dx * 0.6).toFixed(1) + 'px,' + (dy > 0 ? dy : dy * 0.25).toFixed(1) + 'px) scale(' + (1 - u * 0.25).toFixed(3) + ')';
      okno.style.setProperty('--tlo', (1 - u * 0.8).toFixed(3));
    }
  });

  function pusc(e) {
    if (!chwyt || e.pointerId !== chwyt.id) return;
    var c = chwyt;
    chwyt = null;
    var pr = c.probki;
    var szybkosc = pr.length > 1 && e.timeStamp - pr[pr.length - 1][0] < 80
      ? (pr[pr.length - 1][1] - pr[0][1]) / Math.max(pr[pr.length - 1][0] - pr[0][0], 1)
      : 0;
    if (c.os === 'x') {
      var prog = scena.clientWidth * 0.22;
      if (e.type === 'pointerup' && karty.length > 1 && (przesuw < -prog || szybkosc < -0.45)) dalej(1, szybkosc);
      else if (e.type === 'pointerup' && karty.length > 1 && (przesuw > prog || szybkosc > 0.45)) dalej(-1, szybkosc);
      else dojedz(przesuw, szybkosc);
    } else if (c.os === 'y') {
      var el = slajdy[nr].querySelector('img, video');
      var dy = e.clientY - c.y0;
      if (e.type === 'pointerup' && (dy > 110 || (dy > 30 && szybkosc > 0.5))) zamknij();
      else {
        var skad = el.style.transform;
        el.style.transform = '';
        okno.style.removeProperty('--tlo');
        if (el.animate) el.animate([{ transform: skad }, { transform: 'none' }], { duration: 320, easing: JAZDA });
      }
    } else if (e.type === 'pointerup' && !c.cel.closest('img, video, figcaption')) {
      zamknij(); // klik w tło
    }
  }
  scena.addEventListener('pointerup', pusc);
  scena.addEventListener('pointercancel', pusc);

  /* ---- Przyciski, klawisze, rozmiar ----------------------------------------- */

  document.querySelectorAll('[data-lightbox-group]').forEach(function (grupa) {
    grupa.addEventListener('click', function (e) {
      var karta = e.target.closest('[data-full]');
      if (karta && grupa.contains(karta) && !okno.open) otworz(grupa, karta);
    });
  });
  btnZamknij.addEventListener('click', zamknij);
  btnPrev.addEventListener('click', function () { dalej(-1); });
  btnNext.addEventListener('click', function () { dalej(1); });
  okno.addEventListener('cancel', function (e) {
    e.preventDefault(); // Esc: zamykamy z animacją
    zamknij();
  });
  okno.addEventListener('close', posprzataj);
  okno.addEventListener('keydown', function (e) {
    if (e.target.closest('video')) return;
    if (e.key === 'ArrowLeft') dalej(-1);
    else if (e.key === 'ArrowRight') dalej(1);
    else return;
    e.preventDefault();
  });
  window.addEventListener('resize', function () {
    if (!okno.open || powiekszone()) return;
    Object.keys(slajdy).forEach(function (i) { rozmiar(slajdy[i]); });
    rozstaw();
  });
})();
