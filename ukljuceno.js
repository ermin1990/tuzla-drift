// Šta se trenutno nudi u igri: 1 = uključeno, 0 = isključeno. Isključeno ostaje u kodu, samo se ne vidi.
// Čitaju ga i igra (igra.js) i server (server/server.js), pa je dovoljno promijeniti ovdje.
const UKLJUCENO=Object.freeze({
  SLOBODNA:0,          // Slobodna vožnja u izboru trke
  POLIGON:0,           // Poligon u glavnom meniju
  ZAJEDNO_AERODROM:1,  // Zajedno: pista aerodroma
  ZAJEDNO_LUDILO:0,    // Zajedno: Ludilo na gradskim stazama
  ZAJEDNO_TRKA:0,      // Zajedno: trka na gradskim stazama
  ZAJEDNO_POLIGON:0    // Zajedno: Poligon
});
if(typeof module!=='undefined')module.exports=UKLJUCENO;
