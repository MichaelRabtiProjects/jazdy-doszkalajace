/* LajtELka – Jazdy doszkalające — interaktywność strony głównej.
   Osobno: hero (js/scena.js), paski galerii i opinii (js/pasek-auto.js),
   podgląd zdjęć (js/podglad.js), grafik (js/grafik.js).
   Czysty JavaScript, zero bibliotek. */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HAMOWANIE = 'cubic-bezier(.2,.75,.2,1)';

  /** Element rośnie albo maleje płynnie, zamiast przeskakiwać.
      zmien() przełącza klasy; przy zwijaniu do zera (naKoniec) dopiero po ruchu. */
  function plynnie(el, zmien, naKoniec) {
    if (reduceMotion || !el.animate) {
      zmien();
      return;
    }
    var od = el.offsetHeight; // także w połowie poprzedniego ruchu
    el.getAnimations().forEach(function (a) { a.cancel(); });
    if (!naKoniec) zmien();
    var dokad = naKoniec ? 0 : el.offsetHeight;
    var czas = Math.min(750, 340 + Math.abs(dokad - od) * 0.22);
    el.style.overflow = 'hidden';
    var ruch = el.animate(
      [{ height: od + 'px', maxHeight: 'none' }, { height: dokad + 'px', maxHeight: 'none' }],
      { duration: czas, easing: HAMOWANIE }
    );
    ruch.onfinish = function () {
      if (naKoniec) zmien();
      el.style.overflow = '';
    };
  }

  /* ======================================================================
     FAQ — dalsze pytania pod przyciskiem „Pokaż więcej pytań”
     ====================================================================== */
  var faqPokaz = document.querySelector('.faq-pokaz');
  var faqWiecej = document.getElementById('faq-wiecej');

  if (faqPokaz && faqWiecej) {
    var pokazFaq = function (otwarte, odRazu) {
      var przelacz = function () { faqWiecej.classList.toggle('is-otwarte', otwarte); };
      if (odRazu) przelacz();
      else plynnie(faqWiecej, przelacz);
      faqPokaz.setAttribute('aria-expanded', String(otwarte));
      // Przygaszone pytania nie łapią fokusu z klawiatury.
      faqWiecej.querySelectorAll('summary').forEach(function (s) {
        if (otwarte) s.removeAttribute('tabindex');
        else s.setAttribute('tabindex', '-1');
      });
    };
    pokazFaq(false, true);
    faqPokaz.addEventListener('click', function () {
      pokazFaq(faqPokaz.getAttribute('aria-expanded') !== 'true');
    });
    // Klik w przygaszone pytanie też rozwija listę.
    faqWiecej.addEventListener('click', function () {
      if (!faqWiecej.classList.contains('is-otwarte')) pokazFaq(true);
    });
  }

  // Pojedyncze pytanie: <details> otwiera się samo, my dokładamy tylko ruch
  document.querySelectorAll('.faq-item').forEach(function (pytanie) {
    var naglowek = pytanie.querySelector('summary');
    var ruch = null;
    naglowek.addEventListener('click', function (e) {
      if (reduceMotion || !pytanie.animate) return;
      e.preventDefault();
      var zamykamy = pytanie.open && !pytanie.classList.contains('is-zamyka');
      var od = pytanie.offsetHeight;
      if (ruch) ruch.cancel();
      pytanie.open = true;
      pytanie.classList.toggle('is-zamyka', zamykamy);
      var dokad = zamykamy ? naglowek.offsetHeight + pytanie.offsetHeight - pytanie.clientHeight : pytanie.offsetHeight;
      pytanie.style.overflow = 'hidden';
      ruch = pytanie.animate([{ height: od + 'px' }, { height: dokad + 'px' }], { duration: 380, easing: HAMOWANIE });
      ruch.onfinish = function () {
        ruch = null;
        if (zamykamy) pytanie.open = false;
        pytanie.classList.remove('is-zamyka');
        pytanie.style.overflow = '';
      };
    });
  });

  /* ======================================================================
     Mapa miejsc spotkań przy cenniku — zwinięta pod przyciskiem.
     Link #miejsca-spotkan (np. z FAQ) od razu ją rozwija.
     ====================================================================== */
  var miejscaPokaz = document.querySelector('.miejsca-pokaz');
  var miejscaZwijane = document.getElementById('miejsca-zwijane');

  if (miejscaPokaz && miejscaZwijane) {
    var pokazMape = function (otwarte, odRazu) {
      if (otwarte === miejscaZwijane.classList.contains('is-otwarte') &&
        String(otwarte) === miejscaPokaz.getAttribute('aria-expanded')) return;
      var przelacz = function () { miejscaZwijane.classList.toggle('is-otwarte', otwarte); };
      if (odRazu) przelacz();
      else plynnie(miejscaZwijane, przelacz, !otwarte);
      miejscaPokaz.setAttribute('aria-expanded', String(otwarte));
    };
    pokazMape(location.hash === '#miejsca-spotkan', true);
    miejscaPokaz.addEventListener('click', function () {
      pokazMape(miejscaPokaz.getAttribute('aria-expanded') !== 'true');
    });
    // Na dokumencie, nie na linku: i18n.js wstawia treść od nowa, razem z linkiem
    document.addEventListener('click', function (e) {
      // Od razu, bez rozwijania: przeglądarka liczy już, dokąd przewinąć
      if (e.target.closest && e.target.closest('a[href="#miejsca-spotkan"]')) pokazMape(true, true);
    });
  }

  /* ======================================================================
     O mnie — dalsza część pod przyciskiem „Czytaj więcej o mnie”
     ====================================================================== */
  var omniePokaz = document.querySelector('.omnie-pokaz');
  var omnieWiecej = document.getElementById('omnie-wiecej');

  if (omniePokaz && omnieWiecej) {
    var pokazOmnie = function (otwarte, odRazu) {
      var przelacz = function () { omnieWiecej.classList.toggle('is-otwarte', otwarte); };
      if (odRazu) przelacz();
      else plynnie(omnieWiecej, przelacz);
      omniePokaz.setAttribute('aria-expanded', String(otwarte));
      // Linki w przygaszonym tekście nie łapią fokusu z klawiatury.
      omnieWiecej.querySelectorAll('a').forEach(function (a) {
        if (otwarte) a.removeAttribute('tabindex');
        else a.setAttribute('tabindex', '-1');
      });
    };
    pokazOmnie(false, true);
    omniePokaz.addEventListener('click', function () {
      var otworz = omniePokaz.getAttribute('aria-expanded') !== 'true';
      pokazOmnie(otworz);
      // Po zwinięciu wracamy na początek sekcji, żeby nie zgubić miejsca na stronie.
      if (!otworz) {
        var sekcja = document.getElementById('o-mnie');
        if (sekcja && sekcja.getBoundingClientRect().top < 0) {
          sekcja.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      }
    });
    // Klik w przygaszony tekst też rozwija.
    omnieWiecej.addEventListener('click', function () {
      if (!omnieWiecej.classList.contains('is-otwarte')) pokazOmnie(true);
    });
  }

  /* ======================================================================
     Menu mobilne
     ====================================================================== */
  var navToggle = document.getElementById('nav-toggle');
  var mainNav = document.getElementById('main-nav');

  if (navToggle && mainNav) {
    var podMenu = document.querySelectorAll('main, .site-footer, .js-fab');
    var ustawMenu = function (otwarte) {
      if (otwarte === mainNav.classList.contains('is-open')) return;
      mainNav.classList.toggle('is-open', otwarte);
      navToggle.setAttribute('aria-expanded', String(otwarte));
      document.documentElement.classList.toggle('menu-otwarte', otwarte);
      // Pod otwartym menu nic nie łapie fokusu ani dotyku
      podMenu.forEach(function (el) { el.inert = otwarte; });
    };
    navToggle.addEventListener('click', function (e) {
      var otworz = !mainNav.classList.contains('is-open');
      ustawMenu(otworz);
      // Z klawiatury (detail = 0): fokus od razu na pierwszy link
      if (otworz && e.detail === 0) mainNav.querySelector('a').focus();
    });

    // Po kliknięciu w link menu chowa się, zanim strona ruszy do sekcji
    document.querySelectorAll('.main-nav a, .site-header .logo').forEach(function (link) {
      link.addEventListener('click', function () { ustawMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !mainNav.classList.contains('is-open')) return;
      ustawMenu(false);
      navToggle.focus();
    });
    var szeroko = window.matchMedia('(min-width: 60.0625em)'); // próg z css/style.css
    if (szeroko.addEventListener) szeroko.addEventListener('change', function () { ustawMenu(false); });
  }

  /* ======================================================================
     Pojawianie się sekcji przy przewijaniu
     Każdy element animuje się tylko raz. Przy włączonej w systemie opcji
     ograniczenia animacji pokazujemy wszystko od razu.
     ====================================================================== */
  var revealEls = document.querySelectorAll('.reveal');
  var STAGGER_MS = 80;
  var STAGGER_MAX = 5;

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) {
      el.classList.add('is-visible');
    });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        // Elementy, które weszły na ekran w tej samej chwili (np. rząd
        // kart), pojawiają się po kolei co 80 ms — stąd licznik partii.
        var wPartii = 0;
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var krok = Math.min(wPartii, STAGGER_MAX);
            entry.target.style.transitionDelay = krok * STAGGER_MS + 'ms';
            wPartii++;
            entry.target.classList.add('is-visible');
            // Po wjeździe zdejmujemy klasy i opóźnienie — inaczej karta
            // zostałaby z przejściem "reveal" i spóźnionym efektem hover.
            var el = entry.target;
            setTimeout(function () {
              el.classList.remove('reveal', 'is-visible');
              el.style.transitionDelay = '';
            }, 950 + krok * STAGGER_MS);
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.08 }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ======================================================================
     Podświetlanie aktywnej pozycji menu podczas przewijania
     ====================================================================== */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.main-nav a'));

  if ('IntersectionObserver' in window && navLinks.length) {
    var sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = entry.target.getAttribute('id');
          navLinks.forEach(function (link) {
            link.classList.toggle('is-active', link.getAttribute('href') === '#' + id);
          });
        });
      },
      // Sekcja staje się "aktywna", gdy znajdzie się mniej więcej na środku ekranu
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
    );

    navLinks.forEach(function (link) {
      var cel = link.getAttribute('href');
      var target = cel.charAt(0) === '#' && document.querySelector(cel);
      if (target) sectionObserver.observe(target);
    });
    // Tych sekcji nie ma w menu: gdy są na ekranie, nic nie jest podświetlone
    ['hero', 'faq', 'kontakt'].forEach(function (id) {
      var sekcja = document.getElementById(id);
      if (sekcja) sectionObserver.observe(sekcja);
    });
  }

  /* ======================================================================
     Pływające przyciski kontaktu (Zadzwoń, WhatsApp — .js-fab)
     Pokazują się po przewinięciu poza Hero i chowają przy sekcji Kontakt
     (ma te same przyciski) i nad stopką, żeby niczego nie zasłaniać.
     Wspólna logika dla wszystkich .js-fab na stronie.
     ====================================================================== */
  var fabs = Array.prototype.slice.call(document.querySelectorAll('.js-fab'));
  var hero = document.getElementById('hero');
  var footer = document.getElementById('site-footer');

  if (fabs.length && hero && 'IntersectionObserver' in window) {
    var heroVisible = true;
    var footerVisible = false;
    var podPrzyciskami = {
      '#grafik-widget': false,
      '[data-mapa-miejsc]': false,
      '.reviews-filters': false,
      '#galeria [data-pasek-next]': false,
      '#opinie [data-pasek-next]': false,
    };
    // Gdy karta grafiku albo mapa sięga prawie do prawej krawędzi ekranu,
    // przyciski wchodziłyby na godziny, na pasek z przyciskiem "Dalej" i na
    // pinezki (tak samo na filtry opinii i strzałki pasków) — wtedy je
    // chowamy. Dopiero na szerokim ekranie (kontener 1240 px wyśrodkowany)
    // jest dość miejsca po prawej.
    var waskiEkran = window.matchMedia('(max-width: 1360px)');

    var updateFabs = function () {
      var zaslania = waskiEkran.matches && Object.keys(podPrzyciskami).some(function (s) { return podPrzyciskami[s]; });
      fabs.forEach(function (fab) {
        fab.classList.toggle('is-visible', !heroVisible && !footerVisible && !zaslania);
      });
    };

    Object.keys(podPrzyciskami).forEach(function (selektor) {
      var el = document.querySelector(selektor);
      if (!el) return;
      new IntersectionObserver(
        function (entries) {
          podPrzyciskami[selektor] = entries[0].isIntersecting;
          updateFabs();
        },
        { threshold: 0 }
      ).observe(el);
    });
    if (waskiEkran.addEventListener) {
      waskiEkran.addEventListener('change', updateFabs);
    }

    new IntersectionObserver(
      function (entries) {
        heroVisible = entries[0].isIntersecting;
        updateFabs();
      },
      { threshold: 0.15 }
    ).observe(hero);

    // Kontakt i stopka: chowamy, gdy zajmą dolną część ekranu
    var dol = { kontakt: document.getElementById('kontakt'), footer: footer };
    var dolWidac = {};
    Object.keys(dol).forEach(function (nazwa) {
      if (!dol[nazwa]) return;
      new IntersectionObserver(
        function (entries) {
          dolWidac[nazwa] = entries[0].isIntersecting;
          footerVisible = !!(dolWidac.kontakt || dolWidac.footer);
          updateFabs();
        },
        { rootMargin: '0px 0px -90px 0px' }
      ).observe(dol[nazwa]);
    });
  } else {
    fabs.forEach(function (fab) {
      fab.classList.add('is-visible');
    });
  }

  /* ======================================================================
     Opinie — filtry (Wszystkie / Google / Messenger)
     ====================================================================== */
  var reviewsGrid = document.getElementById('reviews-grid');
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
  var reviewItems = reviewsGrid
    ? Array.prototype.slice.call(reviewsGrid.querySelectorAll('.review-item'))
    : [];

  // Wszystkie opinie są w jednym pasku (js/pasek-auto.js). Filtr chowa te,
  // które nie pasują: pasek gaśnie na chwilę i wraca ułożony od nowa.
  if (reviewItems.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.classList.contains('is-active')) return;
        filterBtns.forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        reviewsGrid.classList.add('is-zanika');
        setTimeout(function () {
          reviewItems.forEach(function (item) {
            item.hidden = btn.dataset.filter !== 'all' && item.dataset.source !== btn.dataset.filter;
          });
          reviewsGrid.dispatchEvent(new CustomEvent('jd:pasek-zmiana'));
          reviewsGrid.classList.remove('is-zanika');
        }, reduceMotion ? 0 : 220);
      });
    });
    // Pierwsze opinie z Google pobieramy, zanim ktoś kliknie ich filtr:
    // na telefonie bez Wi-Fi wjeżdżałyby inaczej puste karty
    if ('IntersectionObserver' in window) {
      var przedFiltrem = new IntersectionObserver(function (w) {
        if (!w[0].isIntersecting) return;
        przedFiltrem.disconnect();
        reviewItems.filter(function (el) { return el.dataset.source === 'google'; }).slice(0, 6).forEach(function (el) {
          var img = el.querySelector('img');
          if (img) img.loading = 'eager';
        });
      }, { rootMargin: '700px 0px' });
      przedFiltrem.observe(reviewsGrid);
    }
  }

  /* ======================================================================
     Ruch związany z przewijaniem: elka na trasie w nagłówku, telefon
     w „LajtELka Egzaminy” i konwój pojazdów w „O mnie”.
     ====================================================================== */
  var trasaSlad = document.querySelector('.trasa-slad');
  var trasaAuto = document.querySelector('.trasa-auto');
  var telefon = document.querySelector('[data-telefon]');
  var konwoj = document.querySelector('[data-konwoj]');
  var konwojTor = konwoj && konwoj.querySelector('.konwoj-tor');
  var naEkranie = { telefon: false, konwoj: false };

  /** Koła z promieniem w pikselach — obrót liczymy z przejechanej drogi. */
  function kolaW(svg) {
    if (!svg) return [];
    var skala = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width || 1;
    return Array.prototype.map.call(svg.querySelectorAll('.kolo'), function (g) {
      return { g: g, r: Math.max((g.getBBox().width / 2) * skala, 2) };
    });
  }
  function krec(lista, droga) {
    lista.forEach(function (k) {
      k.g.style.transform = 'rotate(' + (((droga / k.r) * 57.3) % 360).toFixed(1) + 'deg)';
    });
  }
  var kolaElki = trasaAuto ? kolaW(trasaAuto.querySelector('svg')) : [];
  var kolaKonwoju = [];
  var konwojDroga = 0;
  var gasienica = null; // Leopard: ogniwa leżą na ziemi, a czołg po nich jedzie

  function wymiaryKonwoju() {
    if (!konwojTor) return;
    kolaKonwoju = [];
    konwojTor.querySelectorAll('svg').forEach(function (svg) {
      kolaKonwoju = kolaKonwoju.concat(kolaW(svg));
      var ogniwa = svg.querySelector('.pg-ogniwa');
      if (ogniwa) gasienica = { el: ogniwa, skala: svg.getBoundingClientRect().width / svg.viewBox.baseVal.width || 1 };
    });
    konwojDroga = Math.max(konwojTor.scrollWidth - konwoj.clientWidth, 0);
  }

  /* Konwój jedzie z dwóch powodów naraz: miejsce z przewijania strony plus
     to, o ile przesunęła go ręka (złapany myszą albo palcem). Koła i gąsienica
     kręcą się z jednej, wspólnej pozycji, więc zawsze pasują do ruchu. */
  var konwojX = 0; // od lewyKraj() (widać czoło) do 0 (widać ogon)
  var konwojReka = 0;
  var konwojV = 0; // rozpęd po puszczeniu, w pikselach na sekundę
  var konwojKlatka = null;
  var konwojCzas = 0;
  var chwytKonwoju = null; // {id, x0, y0, od, ruszyl, probki}

  function miejsceKonwoju() {
    // Start, gdy połowa pojazdów jest już na ekranie; koniec, zanim schowają
    // się pod nagłówkiem. Dzięki temu widać wszystkie, także motocykl.
    var r = konwojTor.getBoundingClientRect();
    var od = window.innerHeight - r.height * 0.5;
    var dokad = 66 + (window.innerHeight - 66) * 0.12;
    var k = (od - r.top) / Math.max(od - dokad, 1);
    return -konwojDroga * (1 - Math.min(Math.max(k, 0), 1));
  }

  /** Ręką da się odsunąć auta najwyżej tak, że czoło konwoju stoi przy prawej
      krawędzi. Inaczej wyjechałyby z ekranu i nie byłoby za co ich złapać. */
  function lewyKraj() {
    return Math.min(konwoj.clientWidth - konwojTor.offsetWidth, miejsceKonwoju(), 0);
  }

  function ustawKonwoj() {
    var miejsce = miejsceKonwoju();
    if (chwytKonwoju && chwytKonwoju.ruszyl) konwojReka = konwojX - miejsce; // trzymany stoi w ręku
    var x = miejsce + konwojReka;
    if (!chwytKonwoju && konwojKlatka === null) {
      // Za końcem nie ma już czego pokazać; nadmiar od razu przepada
      x = Math.min(Math.max(x, lewyKraj()), 0);
      konwojReka = x - miejsce;
    }
    konwojX = x;
    konwojTor.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
    krec(kolaKonwoju, x);
    if (gasienica) gasienica.el.style.strokeDashoffset = (x / gasienica.skala).toFixed(1);
  }

  /** Puszczony konwój toczy się dalej i hamuje, a za końcem wraca jak na sprężynie. */
  function toczKonwoj(czas) {
    konwojKlatka = null;
    var dt = Math.min((czas - konwojCzas) / 1000, 0.05);
    konwojCzas = czas;
    var kraj = Math.min(Math.max(konwojX, lewyKraj()), 0);
    var za = konwojX - kraj;
    if (za) konwojV += (-110 * za - 21 * konwojV) * dt;
    else {
      // Toczenie: im wolniej, tym wyraźniej hamuje, więc naprawdę staje
      konwojV *= Math.exp(-2.1 * dt);
      konwojV -= Math.sign(konwojV) * Math.min(Math.abs(konwojV), 70 * dt);
    }
    konwojReka += konwojV * dt;
    if (naEkranie.konwoj && (Math.abs(konwojV) > 5 || Math.abs(za) > 0.5)) konwojKlatka = requestAnimationFrame(toczKonwoj);
    ustawKonwoj();
  }

  function pilnujKonwoju() {
    // Na stronie powiększonej dwoma palcami palec przesuwa widok, a nie auta
    var powiekszona = function () { return !!window.visualViewport && window.visualViewport.scale > 1.02; };
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () {
        konwojTor.style.touchAction = powiekszona() ? 'auto' : '';
      });
    }

    konwojTor.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || chwytKonwoju || powiekszona()) return;
      if (konwojKlatka !== null) cancelAnimationFrame(konwojKlatka);
      konwojKlatka = null;
      konwojV = 0;
      chwytKonwoju = { id: e.pointerId, x0: e.clientX, y0: e.clientY, od: konwojX, ruszyl: false, probki: [[e.timeStamp, e.clientX]] };
    });

    window.addEventListener('pointermove', function (e) {
      var c = chwytKonwoju;
      if (!c || e.pointerId !== c.id) return;
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) {
        pusc(e); // przycisk puszczony poza oknem przeglądarki
        return;
      }
      var dx = e.clientX - c.x0;
      if (!c.ruszyl) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - c.y0)) return;
        c.ruszyl = true;
        c.x0 += dx > 0 ? 6 : -6; // bez szarpnięcia na starcie
        dx = e.clientX - c.x0;
        konwoj.classList.add('is-chwyt');
      }
      var x = c.od + dx;
      if (x > 0) x *= 0.35; // za końcem stawia opór
      var lewo = lewyKraj();
      if (x < lewo) x = lewo + (x - lewo) * 0.35;
      konwojX = x;
      c.probki.push([e.timeStamp, e.clientX]);
      while (c.probki.length > 2 && e.timeStamp - c.probki[0][0] > 90) c.probki.shift();
      ustawKonwoj();
    });

    var pusc = function (e) {
      var c = chwytKonwoju;
      if (!c || e.pointerId !== c.id) return;
      chwytKonwoju = null;
      konwoj.classList.remove('is-chwyt');
      var a = c.probki[0];
      var b = c.probki[c.probki.length - 1];
      var rzut = c.ruszyl && e.type === 'pointerup' && e.timeStamp - b[0] < 70 && b[0] - a[0] > 8;
      konwojV = rzut ? Math.max(-3600, Math.min(3600, ((b[1] - a[1]) / (b[0] - a[0])) * 1000)) : 0;
      konwojCzas = performance.now();
      konwojKlatka = requestAnimationFrame(toczKonwoj);
    };
    window.addEventListener('pointerup', pusc);
    window.addEventListener('pointercancel', pusc);
    konwojTor.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // Touchpad i kółko w bok (albo z Shiftem), tak jak na paskach zdjęć
    konwojTor.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (konwojKlatka !== null) cancelAnimationFrame(konwojKlatka);
      konwojKlatka = null;
      konwojReka -= e.deltaX * (e.deltaMode === 1 ? 24 : 1);
      ustawKonwoj();
    }, { passive: false });
  }

  /** 0 = element dopiero wjeżdża od dołu, 1 = właśnie znika górą. */
  function postep(el) {
    var r = el.getBoundingClientRect();
    return Math.min(Math.max((window.innerHeight - r.top) / (window.innerHeight + r.height), 0), 1);
  }

  var czekaNaKlatke = false;
  function przewiniecie() {
    czekaNaKlatke = false;
    if (trasaSlad) {
      var calosc = document.documentElement.scrollHeight - window.innerHeight;
      var p = calosc > 0 ? Math.min(Math.max(window.scrollY / calosc, 0), 1) : 0;
      var droga = p * (trasaAuto.parentNode.clientWidth - trasaAuto.offsetWidth - 8) + 4;
      trasaSlad.style.transform = 'scaleX(' + ((droga + 6) / trasaAuto.parentNode.clientWidth).toFixed(5) + ')';
      trasaAuto.style.transform = 'translate3d(' + droga.toFixed(1) + 'px,0,0)';
      if (!reduceMotion) krec(kolaElki, droga);
    }
    if (reduceMotion) return;
    if (telefon && naEkranie.telefon) {
      var t = postep(telefon);
      var zrzut = telefon.querySelector('img');
      // Najpierw widać górę ekranu; dół serwisu wjeżdża, gdy sekcja jest na środku
      var u = Math.min(Math.max((t - 0.3) / 0.5, 0), 1);
      zrzut.style.transform = 'translate3d(0,' + (-u * Math.max(zrzut.offsetHeight - telefon.clientHeight, 0)).toFixed(1) + 'px,0)';
      telefon.style.setProperty('--ty', (-16 + t * 14).toFixed(2) + 'deg');
      telefon.style.setProperty('--tx', (6 - t * 7).toFixed(2) + 'deg');
    }
    if (konwoj && naEkranie.konwoj && konwojDroga) ustawKonwoj();
  }
  function zaplanuj() {
    if (czekaNaKlatke) return;
    czekaNaKlatke = true;
    requestAnimationFrame(przewiniecie);
  }

  if (konwoj && konwojTor && !reduceMotion && 'IntersectionObserver' in window) {
    konwoj.classList.add('is-ruch');
    wymiaryKonwoju();
    pilnujKonwoju();
  }
  if ('IntersectionObserver' in window) {
    [['telefon', telefon], ['konwoj', konwoj]].forEach(function (para) {
      if (!para[1]) return;
      new IntersectionObserver(function (w) {
        naEkranie[para[0]] = w[0].isIntersecting;
        zaplanuj();
      }, { rootMargin: '80px 0px' }).observe(para[1]);
    });
  }
  window.addEventListener('scroll', zaplanuj, { passive: true });
  window.addEventListener('resize', function () {
    wymiaryKonwoju();
    zaplanuj();
  });
  zaplanuj();

  /* ======================================================================
     Licznik — cyfry w cenniku i w ocenie przeskakują jak w liczniku
     kilometrów. Cena spada w dwóch krokach do właściwej: krok to 10 zł,
     a przy cenach od 1000 zł (pakiet) 100 zł. Ocena rośnie od zera.
     Prawdziwy tekst zostaje na swoim miejscu (niewidoczny na czas ruchu),
     cyfry leżą dokładnie na nim, a potem znikają.
     ====================================================================== */

  /** Kładzie cyfry w pozycji startowej i oddaje funkcję, która je puszcza. */
  function przygotujLicznik(el) {
    var tekst = el.firstChild;
    if (!tekst || tekst.nodeType !== 3) return null;
    var ramka = el.getBoundingClientRect();
    var zakres = document.createRange();
    var warstwa = document.createElement('span');
    warstwa.className = 'licznik';
    warstwa.setAttribute('aria-hidden', 'true');

    // „170 zł” → 190, 180, 170, a pakiet „1600 zł” → 1800, 1700, 1600;
    // kolejne ceny muszą mieć tyle samo cyfr
    var kwota = el.classList.contains('price-value') && /^\d+/.exec(tekst.data);
    var krok = kwota && Number(kwota[0]) >= 1000 ? 100 : 10;
    var ceny = kwota && [2, 1, 0].map(function (n) { return String(Number(kwota[0]) + n * krok); });
    if (ceny && ceny[0].length !== ceny[2].length) ceny = null;

    var nr = 0;
    var najdluzej = 0;
    tekst.data.split('').forEach(function (znak, i) {
      if (!znak.trim()) return;
      zakres.setStart(tekst, i);
      zakres.setEnd(tekst, i + 1);
      var r = zakres.getBoundingClientRect();
      if (!r.width) return;
      var kol = document.createElement('span');
      kol.style.cssText = 'left:' + (r.left - ramka.left) + 'px;top:' + (r.top - ramka.top) + 'px;width:' + r.width +
        'px;height:' + r.height + 'px;line-height:' + r.height + 'px';
      if (ceny && i < ceny[2].length && ceny[0][i] !== ceny[2][i]) {
        // Od góry: cyfra końcowa, pośrednia, startowa. Pasek zjeżdża w dół.
        kol.className = 'licznik-kol licznik-spada';
        kol.setAttribute('data-cyfry', ceny[2][i] + '\n' + ceny[1][i] + '\n' + ceny[0][i]);
        najdluzej = Math.max(najdluzej, 1600);
      } else if (!ceny && /\d/.test(znak)) {
        var czas = 1000 + nr * 180;
        kol.className = 'licznik-kol licznik-rosnie';
        kol.style.setProperty('--cyfra', znak);
        kol.style.setProperty('--czas', czas + 'ms');
        najdluzej = Math.max(najdluzej, czas);
        nr++;
      } else {
        kol.setAttribute('data-cyfry', znak);
      }
      warstwa.appendChild(kol);
    });
    el.classList.add('is-liczy');
    el.appendChild(warstwa);
    return function () {
      if (Math.abs(el.getBoundingClientRect().width - ramka.width) > 1) najdluzej = 0; // inny rozmiar okna: bez ruchu
      void warstwa.offsetHeight;
      warstwa.classList.add('is-krecony');
      setTimeout(function () {
        warstwa.remove();
        el.classList.remove('is-liczy');
      }, najdluzej && najdluzej + 80);
    };
  }

  var liczniki = document.querySelectorAll('.price-value, .rating-value');
  if (liczniki.length && !reduceMotion && 'IntersectionObserver' in window) {
    // Cyfry stają na starcie tuż przed wjazdem liczby na ekran, a ruszają,
    // gdy dobrze ją widać. Inaczej mignęłaby gotowa cena.
    var puscLicznik = [];
    var ktory = function (el) { return Array.prototype.indexOf.call(liczniki, el); };
    var ruszObserver = new IntersectionObserver(function (wpisy) {
      wpisy.forEach(function (w) {
        if (w.intersectionRatio < 0.6) return;
        ruszObserver.unobserve(w.target);
        if (puscLicznik[ktory(w.target)]) puscLicznik[ktory(w.target)]();
      });
    }, { threshold: 0.6 });
    var stanObserver = new IntersectionObserver(function (wpisy) {
      wpisy.forEach(function (w) {
        if (!w.isIntersecting) return;
        stanObserver.unobserve(w.target);
        puscLicznik[ktory(w.target)] = przygotujLicznik(w.target);
        ruszObserver.observe(w.target);
      });
    }, { rootMargin: '160px 0px' });
    liczniki.forEach(function (el) { stanObserver.observe(el); });
  }

  /* ======================================================================
     Wejście prosto do sekcji (np. /#opinie z podstrony): karta grafiku
     wczytuje się i rośnie już po przewinięciu, więc przez chwilę pilnujemy,
     żeby sekcja nie uciekła w dół. Pierwszy ruch gościa to wyłącza.
     ====================================================================== */
  var celWejscia = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  var kartaGrafiku = document.getElementById('grafik-widget');
  var wejscie = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (celWejscia && kartaGrafiku && 'ResizeObserver' in window && (!wejscie || wejscie.type === 'navigate') &&
    (kartaGrafiku.compareDocumentPosition(celWejscia) & Node.DOCUMENT_POSITION_FOLLOWING)) {
    var wysokoscKarty = kartaGrafiku.offsetHeight;
    var straz = new ResizeObserver(function () {
      if (kartaGrafiku.offsetHeight === wysokoscKarty) return;
      wysokoscKarty = kartaGrafiku.offsetHeight;
      celWejscia.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    var ruchy = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    var koniecStrazy = function () {
      straz.disconnect();
      ruchy.forEach(function (r) { window.removeEventListener(r, koniecStrazy); });
    };
    straz.observe(kartaGrafiku);
    ruchy.forEach(function (r) { window.addEventListener(r, koniecStrazy, { passive: true }); });
    setTimeout(koniecStrazy, 6000);
  }

  /* ======================================================================
     Mapa miejsc spotkań — interaktywna mapa Google (Moje Mapy) dopiero
     po kliknięciu „Przybliż na mapie Google”. Do tego czasu strona pokazuje
     zdjęcie satelitarne z własnego serwera i nie łączy się z Mapami Google.
     ====================================================================== */
  var mapaMiejsc = document.querySelector('[data-mapa-miejsc]');
  var mapaSrc = mapaMiejsc && mapaMiejsc.getAttribute('data-mapa-src');
  var mapaPrzybliz = mapaMiejsc && mapaMiejsc.querySelector('[data-mapa-przybliz]');

  var mapaWroc = mapaMiejsc && mapaMiejsc.querySelector('[data-mapa-wroc]');
  var mapaRamka = null;

  if (mapaSrc && mapaPrzybliz) {
    mapaPrzybliz.hidden = false;
    var mapaNota = document.querySelector('[data-mapa-nota]');
    if (mapaNota) mapaNota.hidden = false;

    // „Poprzedni widok” — z powrotem zdjęcie z pinezkami i cenami. Ramka
    // zostaje (ukryta), więc ponowne „Przybliż” pokaże mapę Google bez
    // ponownego ładowania i w tym miejscu, w którym ją zostawiono.
    if (mapaWroc) {
      mapaWroc.addEventListener('click', function () {
        if (mapaRamka) mapaRamka.hidden = true;
        mapaMiejsc.classList.remove('is-google');
        mapaWroc.hidden = true;
        mapaPrzybliz.focus();
      });
    }

    mapaPrzybliz.addEventListener('click', function () {
      if (mapaRamka) {
        mapaRamka.hidden = false;
        mapaMiejsc.classList.add('is-google');
        if (mapaWroc) mapaWroc.hidden = false;
        mapaRamka.focus();
        return;
      }

      // Przybliżenie dobrane do szerokości mapy tak, żeby wszystkie pinezki
      // (Łopuszańska ↔ Będzińska, ok. 16 km) zmieściły się w kadrze, jak na
      // zdjęciu. Środek kadru (ll=) jest w data-mapa-src.
      var szerokosc = mapaMiejsc.clientWidth;
      var zoom = szerokosc >= 800 ? 12 : 11;

      // Telefon: osadzona mapa Google otwiera się z panelem listy, który
      // zasłania całą mapę — lepiej pełny ekran Moich Map w nowej karcie.
      if (szerokosc < 700) {
        window.open(mapaSrc.replace('/embed?', '/viewer?') + '&z=' + zoom, '_blank', 'noopener');
        return;
      }

      var ramka = document.createElement('iframe');
      ramka.src = mapaSrc + '&z=' + zoom;
      ramka.title = document.documentElement.lang === 'en'
        ? 'Google map — LajtELka meeting points'
        : 'Mapa Google — miejsca spotkań LajtELka';
      ramka.setAttribute('allowfullscreen', '');
      ramka.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
      mapaMiejsc.classList.add('is-google');
      mapaMiejsc.appendChild(ramka);
      mapaRamka = ramka;
      if (mapaWroc) mapaWroc.hidden = false;
      ramka.focus();
    });
  }

  /* Dymki pinezek: klik w pinezkę pokazuje NA MAPIE dymek z nazwą, ceną,
     opisem i linkami (dojazd komunikacją / Mapy Google). Bez JS pinezka
     zostaje zwykłym linkiem do trasy komunikacją miejską. */
  var otwartyDymek = null;
  var otwartyPin = null;

  var zamknijDymek = function (oddajFokus) {
    if (!otwartyDymek) return;
    otwartyDymek.hidden = true;
    otwartyPin.classList.remove('is-aktywny');
    otwartyPin.setAttribute('aria-expanded', 'false');
    if (oddajFokus) otwartyPin.focus();
    otwartyDymek = null;
    otwartyPin = null;
  };

  // Dymek nad pinezką; gdy się nie mieści — pod, z prawej albo z lewej.
  var ustawDymek = function () {
    if (!otwartyDymek) return;
    var W = mapaMiejsc.clientWidth;
    var H = mapaMiejsc.clientHeight;
    var x = otwartyPin.offsetLeft; // pinezka ma zerowy rozmiar: to jest punkt na mapie
    var y = otwartyPin.offsetTop;
    var w = otwartyDymek.offsetWidth;
    var h = otwartyDymek.offsetHeight;
    var M = 8; // odstęp od krawędzi mapy
    var srodekX = Math.min(Math.max(x - w / 2, M), W - w - M);
    var srodekY = Math.min(Math.max(y - 18 - h / 2, M), H - h - M);
    var opcje = [
      [srodekX, y - 44 - h], // nad pinezką (ikona ma ok. 36 px wysokości)
      [srodekX, y + 10], // pod
      [x + 22, srodekY], // z prawej
      [x - 22 - w, srodekY], // z lewej
    ];
    // Wąska mapa (telefon): dymek to karta na całą szerokość — na dole mapy,
    // a gdy zasłoniłaby pinezkę, na górze.
    if (W < 600) {
      opcje = [[M, H - M - h], [M, M]];
    }
    var zaslania = function (o) {
      return o[0] < x + 16 && o[0] + w > x - 16 && o[1] < y + 4 && o[1] + h > y - 40;
    };
    var wybor = opcje.filter(function (o) {
      return o[0] >= M && o[0] + w <= W - M && o[1] >= M && o[1] + h <= H - M && !zaslania(o);
    })[0] || opcje.filter(function (o) {
      return o[1] >= M && o[1] + h <= H - M;
    })[0] || [srodekX, Math.max(M, Math.min(y + 10, H - h - M))];
    otwartyDymek.style.left = wybor[0] + 'px';
    otwartyDymek.style.top = wybor[1] + 'px';
  };

  if (mapaMiejsc) {
    mapaMiejsc.querySelectorAll('[data-dymek]').forEach(function (pin) {
      var dymek = document.getElementById(pin.getAttribute('data-dymek'));
      if (!dymek) return;
      pin.setAttribute('aria-expanded', 'false');
      pin.addEventListener('click', function (event) {
        event.preventDefault();
        var tenSam = otwartyPin === pin;
        zamknijDymek(false);
        if (tenSam) return;
        otwartyPin = pin;
        otwartyDymek = dymek;
        pin.classList.add('is-aktywny');
        pin.setAttribute('aria-expanded', 'true');
        dymek.hidden = false;
        ustawDymek();
        dymek.focus({ preventScroll: true });
      });
    });

    mapaMiejsc.querySelectorAll('[data-dymek-zamknij]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        zamknijDymek(true);
      });
    });

    // Klik w samą mapę (poza pinezką i dymkiem) zamyka dymek
    mapaMiejsc.addEventListener('click', function (event) {
      if (!otwartyDymek) return;
      if (event.target.closest('[data-dymek]') || event.target.closest('.mapa-dymek')) return;
      zamknijDymek(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && otwartyDymek) zamknijDymek(true);
    });

    window.addEventListener('resize', ustawDymek);
  }
})();
