# Vožnja

Demo verzija. Trkačka igra u pregledniku na stvarnim ulicama Tuzle i Gornje Tuzle, u nacrtanom stilu.

[![Osam auta juri pored Panonskih jezera](slike/podijeli.jpg)](https://voznja.infinitycreative.agency)

### [Igraj besplatno na voznja.infinitycreative.agency](https://voznja.infinitycreative.agency)

Napravi sobu, pošalji kod i vozite zajedno. Radi na telefonu i računaru, bez instalacije i prijave. [Pogledaj kako igra izgleda](https://ermin1990.github.io/tuzla-drift/).

| Ludilo na telefonu | Album | Garaža |
|---|---|---|
| <img src="slike/telefon-1.webp" width="230" alt="Ludilo na telefonu"> | <img src="slike/album.webp" width="260" alt="Album sličica"> | <img src="slike/garaza.webp" width="260" alt="Garaža"> |

![Poligon, zadnji ostaje](slike/poligon.webp)

![Noćna trka ulicom Maršala Tita](slike/noc.webp)

- 10 levela na dvije mape: vožnja na vrijeme i dostava ćevapa, po širokim i praznim ulicama
- **Protivnici i saobraćaj** su isključeni dok ih ne dodaš: 1, 3 ili 5 protivnika za trke i ispadanje
- **Poligon** (trenutno isključen): zadnji ostaje. Udarci troše energiju, krug se sužava
- **Ludilo**: 75 sekundi bez drugih auta, s raketama, rampama, moćima i nagradama. Svaki dan je nova staza, ista za sve, a važi samo prvi pokušaj
- **Zajedno**: do 8 igrača u sobi s kodom, za početak na pisti aerodroma: prepreke, ubrzanja, rampe i predmeti koje bacaš na druge, bodovi kroz runde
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

Na telefonu su lijevo nitro, gas i kočnica, a desno džojstik za skretanje. Kamera prati auto pod 45°, a drugi pogledi i komande su u Postavkama.

Početni meni je odvojen od igre: Trke (mapa, pa level i postavke te trke), Ludilo, Zajedno, Garaža, Album, Postavke i O igri. Na aerodromu razmak baca predmet.

Šta se nudi u igri mijenja se u `ukljuceno.js` (1 uključeno, 0 isključeno). Vrijedi i za igru i za server; server treba ponovo pokrenuti. Strelice i Enter rade i u meniju, a Esc vraća nazad.

## Pokretanje lokalno

Nema instalacije ni builda:

```bash
python3 -m http.server 8642
```

Zatim otvori http://localhost:8642/igra.html. Za igru zajedno treba server, koji servira i samu igru:

```bash
cd server && npm install && node server.js
```

Zatim otvori http://localhost:8090. Postavke (varijable okruženja): `PORT`, `HOST`, `PROXY=1` iza reverse proxyja, `ORIGIN` za druge adrese s kojih se smije spojiti. Uz `docker compose up -d --build` radi u kontejneru na `127.0.0.1:8090`. Proxy treba propustiti WebSocket na `/ws`. Provjera: `npm test`.

## Fajlovi

- `index.html`: naslovna stranica na GitHubu
- `igra.html`: stranica igre (server je daje na `/`)
- `slike/`: slike i snimak za naslovnu
- `igra.js`: cijela igra (Canvas 2D, bez biblioteka)
- `ukljuceno.js`: šta je trenutno uključeno u igri
- `slike/reklame/`: logoi na bilbordima uz stazu. Nova reklama: dodaj sliku, red u `REKLAME` u `igra.js` i putanju u `server/server.js`
- `server/`: server za igru zajedno (Node, `ws`)
- `mapa.js`, `mapa-gornja.js`: podaci mapa
- `skica.html`: prva skica igre
- `test-*.js`: pomoćni testovi za konzolu preglednika

## Podaci mape

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licenca ODbL. Podaci u `mapa.js` i `mapa-gornja.js` su izvedeni iz OpenStreetMapa i dostupni pod istom licencom.
