"use strict";
// KVIZONA · Kvizaške večeri: gotovi recepti za način voditelja (samo podaci).
// Svaka runda bira pitanja iz postojeće baze: kat = ključevi kategorija, vrste = vrste pitanja (null = sve koje se vide na projektoru),
// tez = "lako" | "tesko" | null, broj = pitanja u kratkoj i punoj verziji, bod = bodovi po pitanju.
// bozic = runde božićne verzije (u sezoni SEZONA zadana je božićna, a može se odabrati i izvan nje).
// Školska večer: uzrast bira kategoriju; "@" u kat = odabrani uzrast, subj = predmeti (popis ili po uzrastu),
// dop = kategorije za dopunu kad uzrast nema dovoljno pitanja tog predmeta.
(() => {
const OPCE = ["povijest", "geografija", "umjetnost", "sport", "znanost", "hrvatska", "film", "glazba", "mitologija", "hrana"];
const SPORT = ["sport", "nogomet", "kosarka", "rukomet", "f1", "olimpijske"];
const SEZONA = {od: [12, 1], do: [1, 6]};
const VECERI = [
  {id: "obitelj", n: "Obiteljska večer", i: "👨‍👩‍👧", opis: "Lagana pitanja za sve generacije, od zagrijavanja do finala.",
   ekipe: "2–6", tezina: "lagano do srednje", min: {kratka: 20, puna: 35},
   runde: [
    {n: "Zagrijavanje", opis: "Lagana pitanja za opuštanje: odaberite odgovor ili recite je li točno.", kat: OPCE.concat(["zivotinje", "biljke", "crtici", "zdravlje"]), vrste: ["abc", "istina"], tez: "lako", broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Opća kultura", opis: "Pitanja iz svega pomalo, s ponuđenim odgovorima ili odgovorom na papir.", kat: OPCE, vrste: ["abc", "upis"], tez: null, broj: {kratka: 4, puna: 6}, bod: 10},
    {n: "Prepoznaj", opis: "Tragovi i pojmovi: tko prvi prepozna o čemu je riječ?", kat: OPCE.concat(["zivotinje", "crtici", "domovina"]), vrste: ["tragovi", "veza"], tez: null, broj: {kratka: 2, puna: 4}, bod: 10},
    {n: "Izazov", opis: "Uljezi, točno ili netočno, više ili manje i procjene.", kat: OPCE.concat(["cinjenice"]), vrste: ["uljez", "istina", "vise", "procjena"], tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Finale", opis: "Teža pitanja za dvostruke bodove.", kat: OPCE, vrste: ["abc", "upis"], tez: "tesko", broj: {kratka: 2, puna: 3}, bod: 20, fin: true}
   ],
   bozic: [
    {n: "Blagdanski običaji", opis: "Kako slavimo Božić i Advent: odaberite odgovor ili recite je li točno.", kat: ["bozic"], vrste: ["abc", "istina"], tez: "lako", broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Opća kultura", opis: "Pitanja iz svega pomalo, s ponuđenim odgovorima ili odgovorom na papir.", kat: OPCE, vrste: ["abc", "upis"], tez: null, broj: {kratka: 4, puna: 6}, bod: 10},
    {n: "Božićni tragovi", opis: "Tragovi i parovi: tko prvi prepozna o čemu je riječ?", kat: ["bozic"], vrste: ["tragovi", "spoji"], tez: null, broj: {kratka: 2, puna: 4}, bod: 10},
    {n: "Zimski izazov", opis: "Točno ili netočno, uljezi i poredaj redom.", kat: ["bozic"], vrste: ["istina", "uljez", "redom"], tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Finale", opis: "Najteža božićna pitanja za dvostruke bodove.", kat: ["bozic"], vrste: ["abc", "upis"], tez: "tesko", broj: {kratka: 2, puna: 3}, bod: 20, fin: true}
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
   ],
   bozic: [
    {n: "Opća kultura", opis: "Zagrijavanje iz svega pomalo.", kat: OPCE, vrste: ["abc", "upis"], tez: null, broj: {kratka: 4, puna: 6}, bod: 10},
    {n: "Povijest i geografija", opis: "Godine, ljudi, države i gradovi.", kat: ["povijest", "geografija"], vrste: ["abc", "upis", "istina", "uljez"], tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Božić u svijetu", opis: "Blagdanski običaji, pjesme i filmovi iz cijelog svijeta.", kat: ["bozic"], vrste: ["abc", "upis", "istina"], tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Sport", opis: "Nogomet, košarka, rukomet, Formula 1 i Olimpijske igre.", kat: SPORT, vrste: ["abc", "upis", "istina", "uljez"], tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Božićni tragovi i veze", opis: "Tragovi i uljezi: što ranije pogodite, to bolje.", kat: ["bozic"], vrste: ["tragovi", "uljez"], tez: null, broj: {kratka: 2, puna: 4}, bod: 10},
    {n: "Finale", opis: "Najteža božićna pitanja za dvostruke bodove.", kat: ["bozic"], vrste: ["abc", "upis"], tez: "tesko", broj: {kratka: 2, puna: 4}, bod: 20, fin: true}
   ]},
  {id: "skola", n: "Školska večer", i: "🎒", opis: "Kviz za razred na jednom ekranu: hrvatski, matematika, priroda i finale. Bira se uzrast.",
   ekipe: "2–8", tezina: "prema uzrastu", min: {kratka: 20, puna: 30},
   uzrast: [{k: "s12", n: "1.–2. razred"}, {k: "s34", n: "3.–4. razred"}, {k: "s56", n: "5.–6. razred"}, {k: "s78", n: "7.–8. razred"}],
   runde: [
    {n: "Hrvatski jezik", opis: "Riječi, rečenice i pravopis.", kat: ["@"], subj: ["hrv"], dop: {s78: ["s56"]}, vrste: null, tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Matematika", opis: "Računanje, oblici i zadaci s riječima.", kat: ["@"], subj: ["mat"], vrste: null, tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Priroda i svijet", opis: "Priroda, ljudi i svijet oko nas.", kat: ["@"], subj: {s12: ["pid"], s34: ["pid"], s56: ["pri", "geo"], s78: ["bio", "fiz", "kem", "geo"]}, vrste: null, tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Miješano", opis: "Pitanja iz svih predmeta.", kat: ["@"], vrste: null, tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Finale", opis: "Najteža pitanja za dvostruke bodove.", kat: ["@"], vrste: null, tez: "tesko", broj: {kratka: 2, puna: 3}, bod: 20, fin: true}
   ],
   bozic: [
    {n: "Hrvatski jezik", opis: "Riječi, rečenice i pravopis.", kat: ["@"], subj: ["hrv"], dop: {s78: ["s56"]}, vrste: null, tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Matematika", opis: "Računanje, oblici i zadaci s riječima.", kat: ["@"], subj: ["mat"], vrste: null, tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Priroda i svijet", opis: "Priroda, ljudi i svijet oko nas.", kat: ["@"], subj: {s12: ["pid"], s34: ["pid"], s56: ["pri", "geo"], s78: ["bio", "fiz", "kem", "geo"]}, vrste: null, tez: null, broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Božićna runda", opis: "Lagana pitanja o Božiću, Adventu i zimi.", kat: ["bozic"], vrste: ["abc", "istina"], tez: "lako", broj: {kratka: 3, puna: 5}, bod: 10},
    {n: "Finale", opis: "Božićno finale za dvostruke bodove.", kat: ["bozic"], vrste: ["abc", "istina", "upis"], tez: "lako", broj: {kratka: 2, puna: 3}, bod: 20, fin: true}
   ]}
];
window.KV = Object.assign(window.KV || {}, {veceri: VECERI, veceriSezona: SEZONA});
})();
