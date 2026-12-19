// Podwyżka stawki: nowe rezerwacje liczą się po nowej cenie, a złożone
// wcześniej zachowują starą (Regulamin § 2 ust. 3). Uruchomienie:
//   node --test "testy/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { STAWKI, stawkaZaGodzine } from '../lib/dostepnosc.js';
import { cenaZaGodzine, cenaJazdy, widokPubliczny } from '../lib/rezerwacje.js';
import { mailPrzypomnienie, opisCeny } from '../lib/maile.js';
import { DOPLATA_ZA_GODZINE } from '../lib/miejsca.js';
import { WERSJA_REGULAMINU } from '../lib/dokumenty.js';

const PODWYZKA = STAWKI.find((s) => s.stawka === 170).od;
const sekunde = (chwila, ile) =>
  new Date(Date.parse(chwila.replace(' ', 'T') + 'Z') + ile * 1000).toISOString().replace('T', ' ').slice(0, 19);
const PRZED = sekunde(PODWYZKA, -1);

function jazda(nadpisz = {}) {
  return {
    data: '2026-12-28', start_min: 840, koniec_min: 960, miejsce: 'ferio', jezyk: 'pl', doplata_h: 0, status: 'potwierdzona',
    imie: 'Anna Kowalska', email: 'anna@example.com', telefon: '600100200', kwota_zadatku: 80, kod_rezerwacji: 'JD-2812-14',
    utworzono_o: PRZED,
    ...nadpisz,
  };
}

test('stawki są ułożone rosnąco w czasie, a ostatnia to obecna cena', () => {
  for (let i = 1; i < STAWKI.length; i++) assert.ok(STAWKI[i - 1].od < STAWKI[i].od);
  assert.match(PODWYZKA, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  assert.equal(stawkaZaGodzine('2099-01-01 00:00:00'), STAWKI.at(-1).stawka);
});

test('granica podwyżki co do sekundy, oba formaty daty', () => {
  assert.equal(stawkaZaGodzine(PRZED), 160);
  assert.equal(stawkaZaGodzine(PODWYZKA), 170);
  assert.equal(stawkaZaGodzine(PRZED.replace(' ', 'T') + '.999Z'), 160);
  assert.equal(stawkaZaGodzine(PODWYZKA.replace(' ', 'T') + '.000Z'), 170);
});

test('rezerwacja sprzed podwyżki zachowuje 160 zł/h (z dojazdem 175)', () => {
  assert.equal(cenaZaGodzine(jazda()), 160);
  assert.equal(cenaJazdy(jazda()), 320);
  assert.equal(cenaZaGodzine(jazda({ doplata_h: DOPLATA_ZA_GODZINE })), 175);
  assert.match(mailPrzypomnienie(jazda(), 'x', {}, new Date('2026-12-27T10:00:00Z')).tekst, /: 320 zł/);
});

test('nowa rezerwacja kosztuje 170 zł/h (z dojazdem 185)', () => {
  const nowa = jazda({ utworzono_o: PODWYZKA });
  assert.equal(cenaZaGodzine(nowa), 170);
  assert.equal(cenaJazdy(nowa), 340);
  assert.equal(cenaJazdy({ ...nowa, koniec_min: nowa.start_min + 180 }), 510);
  assert.equal(cenaJazdy({ ...nowa, koniec_min: nowa.start_min + 240 }), 680);
  assert.equal(cenaJazdy({ ...nowa, doplata_h: DOPLATA_ZA_GODZINE }), 370);
  assert.equal(opisCeny({ ...nowa, doplata_h: DOPLATA_ZA_GODZINE }), '185 zł/h (w tym 15 zł/h za dojazd)');
  const w = widokPubliczny(nowa);
  assert.equal(w.cena_za_godzine, 170);
  assert.equal(w.do_zaplaty_na_miejscu, 260);
  assert.match(mailPrzypomnienie(nowa, 'x', {}, new Date('2026-12-27T10:00:00Z')).tekst, /: 340 zł/);
});

test('ceny w tekstach strony i regulaminie zgadzają się z obecną stawką', () => {
  const plik = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  const s = STAWKI.at(-1).stawka;
  const stara = STAWKI.at(-2).stawka;
  for (const p of ['static/index.html', 'static/en.html']) {
    const html = plik(p);
    assert.ok(html.includes(`<span class="price-value">${s} zł</span>`), p + ': stawka');
    assert.ok(html.includes(`<span class="price-value">${s * 2} zł</span>`), p + ': 2 h');
    assert.ok(html.includes(`<span class="price-value">${s * 3} zł</span>`), p + ': 3 h');
    assert.ok(html.includes(`"price": "${s}"`), p + ': dane dla Google');
    assert.ok(!html.includes(`${stara + DOPLATA_ZA_GODZINE} zł`), p + ': stara cena z dojazdem');
    assert.ok(!html.includes(`${stara * 2} zł`), p + ': stara cena 2 h');
  }
  const regulamin = plik('static/regulamin.html');
  assert.ok(regulamin.includes(`<strong>${s} zł/h</strong> (${s * 2} / ${s * 3} / ${s * 4} zł)`));
  assert.ok(regulamin.includes(WERSJA_REGULAMINU.split('-').reverse().join('.')), 'data w regulaminie = WERSJA_REGULAMINU');
});
