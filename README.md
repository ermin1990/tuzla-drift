# Tuzla Drift

Trkačka igra u pregledniku na stvarnim ulicama Tuzle i Gornje Tuzle, u nacrtanom stilu.

**Igraj: https://ermin1990.github.io/tuzla-drift/**

- 10 levela na dvije mape: trke, ispadanje i dostava ćevapa
- obavezne kontrolne tačke, garaža, nadogradnje, kiša i noć
- radi na računaru i na telefonu

## Komande

| Računar | |
|---|---|
| Strelice ili WASD | vožnja |
| Razmak | ručna kočnica |
| Shift | nitro |
| R | nazad na stazu |
| P | pauza |
| Z | zoom |

Na telefonu drži prst na ekranu i povuci kud želiš da auto ide. Povuci nazad za kočnicu, a drugi prst je nitro. Druge komande su u Opcijama.

## Pokretanje lokalno

Nema instalacije ni builda:

```bash
python3 -m http.server 8642
```

Zatim otvori http://localhost:8642.

## Fajlovi

- `igra.js`: cijela igra (Canvas 2D, bez biblioteka)
- `mapa.js`, `mapa-gornja.js`: podaci mapa
- `skica.html`: prva skica igre
- `test-*.js`: pomoćni testovi za konzolu preglednika

## Podaci mape

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licenca ODbL. Podaci u `mapa.js` i `mapa-gornja.js` su izvedeni iz OpenStreetMapa i dostupni pod istom licencom.
