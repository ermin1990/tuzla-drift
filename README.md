# Tuzla Drift

Trkačka igra u pregledniku na stvarnim ulicama Tuzle i Gornje Tuzle, u nacrtanom stilu.

**Igraj: https://ermin1990.github.io/tuzla-drift/**

- 10 levela na dvije mape: trke, ispadanje i dostava ćevapa
- **Ludilo**: 75 sekundi bez drugih auta, s raketama, rampama, moćima i nagradama. Svaki dan je nova staza, ista za sve, a važi samo prvi pokušaj
- **Album**: 18 sličica poznatih mjesta s kratkom pričom o svakom
- slobodna vožnja sa skrivenim ćevapima i kozama, te duh tvog najboljeg kruga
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

Na telefonu su lijevo nitro, gas i kočnica, a desno džojstik za skretanje. Druge komande, pogled pod 45° ili odozgo i kamera koja prati auto su u Opcijama.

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
