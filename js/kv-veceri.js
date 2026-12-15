"use strict";
// KVIZONA · Kvizaške večeri: gotovi recepti za način voditelja (samo podaci).
// Svaka runda bira pitanja iz postojeće baze: kat = ključevi kategorija, vrste = vrste pitanja (null = sve koje se vide na projektoru),
// tez = "lako" | "tesko" | null, broj = pitanja u kratkoj i punoj verziji, bod = bodovi po pitanju.
(() => {
const OPCE = ["povijest", "geografija", "umjetnost", "sport", "znanost", "hrvatska", "film", "glazba", "mitologija", "hrana"];
const SPORT = ["sport", "nogomet", "kosarka", "rukomet", "f1", "olimpijske"];
const VECERI = [
  {id: "obitelj", n: "Obiteljska večer", i: "👨‍👩‍👧", opis: "Lagana pitanja za sve generacije, od zagrijavanja do finala.",
   ekipe: "2–6", tezina: "lagano do srednje", min: {kratka: 20, puna: 35},
   runde: [
    {n: "Zagrijavanje", opis: "Lagana pitanja za opuštanje: odaberite odgovor ili recite je li točno.", kat: OPCE.concat(["zivotinje", "biljke", "crtici", "zdravlje"]), vrste: ["abc", "istina"], tez: "lako", broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Opća kultura", opis: "Pitanja iz svega pomalo, s ponuđenim odgovorima ili odgovorom na papir.", kat: OPCE, vrste: ["abc", "upis"], tez: null, broj: {kratka: 4, puna: 6}, bod: 10},
    {n: "Prepoznaj", opis: "Tragovi i pojmovi: tko prvi prepozna o čemu je riječ?", kat: OPCE.concat(["zivotinje", "crtici", "domovina"]), vrste: ["tragovi", "veza"], tez: null, broj: {kratka: 2, puna: 4}, bod: 10},
    {n: "Izazov", opis: "Uljezi, točno ili netočno, više ili manje i procjene.", kat: OPCE.concat(["cinjenice"]), vrste: ["uljez", "istina", "vise", "procjena"], tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Finale", opis: "Teža pitanja za dvostruke bodove.", kat: OPCE, vrste: ["abc", "upis"], tez: "tesko", broj: {kratka: 2, puna: 3}, bod: 20, fin: true}
   ]},
  {id: "pub", n: "Pub kviz kod kuće", i: "🍻", opis: "Pravi pub kviz u dnevnom boravku: šest rundi i finale za ekipe koje vole izazov.",
   ekipe: "2–8", tezina: "srednje do teško", min: {kratka: 25, puna: 45},
   runde: [
    {n: "Opća kultura", opis: "Zagrijavanje iz svega pomalo.", kat: OPCE, vrste: ["abc", "upis"], tez: null, broj: {kratka: 4, puna: 6}, bod: 10},
    {n: "Povijest i geografija", opis: "Godine, ljudi, države i gradovi.", kat: ["povijest", "geografija"], vrste: ["abc", "upis", "istina", "uljez"], tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Film i glazba", opis: "Filmovi, serije, pjesme i izvođači, domaći i strani.", kat: ["film", "glazba", "domglazba", "domace"], vrste: ["abc", "upis", "istina", "uljez"], tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Sport", opis: "Nogomet, košarka, rukomet, Formula 1 i Olimpijske igre.", kat: SPORT, vrste: ["abc", "upis", "istina", "uljez"], tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Tragovi i veze", opis: "Što ranije pogodite, to bolje.", kat: OPCE.concat(["nogomet", "ww2"]), vrste: ["tragovi", "veza"], tez: null, broj: {kratka: 2, puna: 4}, bod: 10},
    {n: "Finale", opis: "Najteža pitanja večeri za dvostruke bodove.", kat: OPCE, vrste: ["abc", "upis"], tez: "tesko", broj: {kratka: 2, puna: 4}, bod: 20, fin: true}
   ]},
  {id: "bozic", n: "Božićni kviz", i: "🎄", opis: "Blagdanska večer o Božiću, Adventu i zimi.", oznaka: "Blagdanski",
   ekipe: "2–6", tezina: "lagano", min: {kratka: 15, puna: 25}, sezona: {od: [12, 1], do: [12, 26]},
   runde: [
    {n: "Blagdanski običaji", opis: "Kako slavimo Božić i Advent.", kat: ["bozic"], vrste: ["abc", "istina", "uljez"], tez: "lako", broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Zimska opća kultura", opis: "Lagana pitanja iz svega pomalo.", kat: OPCE, vrste: ["abc", "istina"], tez: "lako", broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Božić posvuda", opis: "Blagdani u Hrvatskoj i svijetu.", kat: ["bozic"], vrste: null, tez: null, broj: {kratka: 2, puna: 4}, bod: 10},
    {n: "Finale", opis: "Najteža božićna pitanja za dvostruke bodove.", kat: ["bozic"], vrste: null, tez: "tesko", broj: {kratka: 2, puna: 3}, bod: 20, fin: true}
   ]}
];
window.KV = Object.assign(window.KV || {}, {veceri: VECERI});
})();
