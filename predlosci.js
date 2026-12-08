"use strict";
// KVIZONA · predlošci za kviz za događaj
// Svako polje: k (ključ), l (oznaka), t ("text" | "num" | "year" | "who"), ph (primjer).
// Pitanja: f(v) vraća pitanje ili null ako polje nije popunjeno. v.g = "a" za ženski rod, "" za muški.
(() => {
const n = s => String(s || "").trim();
const num = s => { const x = parseInt(String(s).replace(/[^\d-]/g, ""), 10); return Number.isFinite(x) ? x : null; };
// A/B/C/D s brojem: točan odgovor i tri bliska broja
function numQ(question, value, steps, unit, explanation){
  const v = num(value); if(v === null) return null;
  const opts = new Set([v]);
  for(const s of steps){ if(opts.size >= 4) break; if(v + s > 0) opts.add(v + s); }
  const list = [...opts].sort((a, b) => a - b).map(x => String(x) + (unit || ""));
  return {question, answers: list, correct: list.indexOf(String(v) + (unit || "")), explanation: explanation || ""};
}
const upis = (question, answer, explanation) => n(answer) ? {type: "upis", question, answers: n(answer).split(/\s*[,/]\s*/).filter(Boolean).slice(0, 5), explanation: explanation || ""} : null;
const who = (question, a, b, pick, explanation) => (n(a) && n(b) && (pick === "a" || pick === "b")) ? {question, answers: [n(a), n(b), "Oboje istovremeno"], correct: pick === "a" ? 0 : 1, explanation: explanation || ""} : null;

window.KVIZONA_TEMPLATES = {
  rodjendan: {
    n: "Rođendan", i: "🎂", gender: true,
    fields: [
      {k: "ime", l: "Ime slavljenika", t: "text", ph: "npr. Ana", req: true},
      {k: "god", l: "Koliko godina puni", t: "num", ph: "npr. 30"},
      {k: "grad", l: "Grad rođenja", t: "text", ph: "npr. Split"},
      {k: "hrana", l: "Omiljena hrana", t: "text", ph: "npr. pizza"},
      {k: "film", l: "Omiljeni film ili serija", t: "text", ph: "npr. Prijatelji"},
      {k: "pjesma", l: "Omiljeni izvođač ili pjesma", t: "text", ph: "npr. Oliver Dragojević"},
      {k: "hobi", l: "Hobi", t: "text", ph: "npr. planinarenje"},
      {k: "nadimak", l: "Nadimak", t: "text", ph: "npr. Anči"},
      {k: "posao", l: "Čime se bavi (posao, škola)", t: "text", ph: "npr. medicinska sestra"}
    ],
    q: v => [
      numQ("Koliko godina danas slavi " + v.ime + "?", v.god, [-1, 1, 2, -2, 5], "", "Sretan rođendan!"),
      upis("U kojem je gradu " + v.ime + " rođen" + v.g + "?", v.grad),
      upis("Što " + v.ime + " najviše voli jesti?", v.hrana),
      upis("Koji film ili seriju " + v.ime + " može gledati uvijek iznova?", v.film),
      upis("Kojeg izvođača ili koju pjesmu " + v.ime + " najviše voli?", v.pjesma),
      upis("Čime se " + v.ime + " najradije bavi u slobodno vrijeme?", v.hobi),
      upis("Kako prijatelji od milja zovu slavljeni" + (v.g ? "cu" : "ka") + "?", v.nadimak),
      upis("Čime se " + v.ime + " bavi?", v.posao)
    ],
    cats: ["cinjenice", "glazba", "film"]
  },
  momacka: {
    n: "Momačka / djevojačka", i: "🥂", gender: true,
    fields: [
      {k: "ime", l: "Ime mladoženje ili mladenke koja slavi", t: "text", ph: "npr. Marko", req: true},
      {k: "partner", l: "Ime partnera ili partnerice", t: "text", ph: "npr. Iva", req: true},
      {k: "gdje", l: "Gdje su se upoznali", t: "text", ph: "npr. na faksu"},
      {k: "godina", l: "Godina upoznavanja", t: "year", ph: "npr. 2018"},
      {k: "volim", l: "Tko je prvi rekao „volim te“", t: "who", ph: ""},
      {k: "put", l: "Najljepše zajedničko putovanje", t: "text", ph: "npr. Lisabon"},
      {k: "ne", l: "Što nikad ne bi pojeo/la", t: "text", ph: "npr. jetrica"},
      {k: "datum", l: "Datum ili mjesec vjenčanja", t: "text", ph: "npr. lipanj"},
      {k: "navika", l: "Smiješna navika", t: "text", ph: "npr. pjeva pod tušem"}
    ],
    q: v => [
      upis("Gdje su se " + v.ime + " i " + v.partner + " upoznali?", v.gdje),
      numQ("Koje su se godine " + v.ime + " i " + v.partner + " upoznali?", v.godina, [-1, 1, -2, 2]),
      who("Tko je prvi rekao „volim te“?", v.ime, v.partner, v.volim),
      upis("Gdje su " + v.ime + " i " + v.partner + " bili na najljepšem zajedničkom putovanju?", v.put),
      upis("Što " + v.ime + " nikad ne bi poj" + (v.g ? "ela" : "eo") + "?", v.ne),
      upis("Kad je vjenčanje?", v.datum),
      upis("Koju smiješnu naviku ima " + v.ime + "?", v.navika)
    ],
    cats: ["domglazba", "film", "zenski"]
  },
  vjencanje: {
    n: "Vjenčanje", i: "💍", gender: false,
    fields: [
      {k: "a", l: "Ime mladenke", t: "text", ph: "npr. Iva", req: true},
      {k: "b", l: "Ime mladoženje", t: "text", ph: "npr. Marko", req: true},
      {k: "gdje", l: "Gdje su se upoznali", t: "text", ph: "npr. na moru u Makarskoj"},
      {k: "godina", l: "Godina upoznavanja", t: "year", ph: "npr. 2016"},
      {k: "prosidba", l: "Gdje je bila prosidba", t: "text", ph: "npr. na Sljemenu"},
      {k: "medeni", l: "Kamo idu na medeni mjesec", t: "text", ph: "npr. Bali"},
      {k: "kuha", l: "Tko bolje kuha", t: "who", ph: ""},
      {k: "volim", l: "Tko je prvi rekao „volim te“", t: "who", ph: ""},
      {k: "pjesma", l: "Njihova pjesma", t: "text", ph: "npr. Perfect"}
    ],
    q: v => [
      upis("Gdje su se " + v.a + " i " + v.b + " upoznali?", v.gdje),
      numQ("Koje su se godine mladenci upoznali?", v.godina, [-1, 1, -2, 2]),
      upis("Gdje je " + v.b + " zaprosio " + v.a + "?", v.prosidba),
      upis("Kamo mladenci idu na medeni mjesec?", v.medeni),
      who("Tko u kući bolje kuha?", v.a, v.b, v.kuha),
      who("Tko je prvi rekao „volim te“?", v.a, v.b, v.volim),
      upis("Koja je pjesma „njihova pjesma“?", v.pjesma)
    ],
    cats: ["domglazba", "film", "hrana"]
  },
  firma: {
    n: "Team building", i: "🏢", gender: false,
    fields: [
      {k: "tvrtka", l: "Naziv tvrtke ili tima", t: "text", ph: "npr. Kvizona d.o.o.", req: true},
      {k: "osnovana", l: "Godina osnivanja", t: "year", ph: "npr. 2010"},
      {k: "broj", l: "Broj zaposlenih", t: "num", ph: "npr. 45"},
      {k: "grad", l: "Grad sjedišta", t: "text", ph: "npr. Zagreb"},
      {k: "direktor", l: "Ime direktora ili voditelja", t: "text", ph: "npr. Petra Horvat"},
      {k: "proizvod", l: "Najpoznatiji proizvod ili usluga", t: "text", ph: "npr. aplikacija za kvizove"},
      {k: "rano", l: "Tko prvi dolazi u ured", t: "text", ph: "npr. Ivan"},
      {k: "kava", l: "Koliko kava ured popije dnevno", t: "num", ph: "npr. 30"}
    ],
    q: v => [
      numQ("Koje je godine osnovana tvrtka " + v.tvrtka + "?", v.osnovana, [-2, 2, -5, 3]),
      numQ("Koliko je ljudi zaposleno u tvrtki " + v.tvrtka + "?", v.broj, [-5, 5, 10, -10]),
      upis("U kojem je gradu sjedište tvrtke?", v.grad),
      upis("Kako se zove naš direktor ili voditelj?", v.direktor),
      upis("Koji je naš najpoznatiji proizvod ili usluga?", v.proizvod),
      upis("Tko svako jutro prvi dolazi u ured?", v.rano),
      numQ("Koliko otprilike kava ured popije u jednom danu?", v.kava, [-10, 10, 20, -5])
    ],
    cats: ["povijest", "geografija", "mozgalice"]
  },
  razred: {
    n: "Razred / škola", i: "🏫", gender: false,
    fields: [
      {k: "skola", l: "Naziv škole", t: "text", ph: "npr. OŠ Ivana Gorana Kovačića", req: true},
      {k: "osnovana", l: "Godina osnivanja škole", t: "year", ph: "npr. 1965"},
      {k: "razrednik", l: "Ime razrednika ili razrednice", t: "text", ph: "npr. Marija Kovač"},
      {k: "predmet", l: "Predmet koji predaje razrednik/ca", t: "text", ph: "npr. matematika"},
      {k: "ravnatelj", l: "Ime ravnatelja ili ravnateljice", t: "text", ph: "npr. Ivo Babić"},
      {k: "ucenika", l: "Broj učenika u razredu", t: "num", ph: "npr. 24"},
      {k: "izlet", l: "Kamo je bio posljednji izlet", t: "text", ph: "npr. Plitvice"}
    ],
    q: v => [
      numQ("Koje je godine osnovana naša škola?", v.osnovana, [-5, 5, -10, 10]),
      upis("Kako se zove naš razrednik ili razrednica?", v.razrednik),
      upis("Koji predmet predaje naš razrednik ili razrednica?", v.predmet),
      upis("Kako se zove ravnatelj ili ravnateljica škole?", v.ravnatelj),
      numQ("Koliko je učenika u našem razredu?", v.ucenika, [-2, 2, -1, 3]),
      upis("Kamo smo išli na posljednji izlet?", v.izlet)
    ],
    cats: ["s56", "s78", "mozgalice"]
  },
  obitelj: {
    n: "Obiteljsko okupljanje", i: "👨‍👩‍👧", gender: false,
    fields: [
      {k: "obitelj", l: "Prezime obitelji", t: "text", ph: "npr. Horvat", req: true},
      {k: "najstariji", l: "Najstariji član obitelji", t: "text", ph: "npr. baka Marija"},
      {k: "god", l: "Koliko godina ima najstariji član", t: "num", ph: "npr. 87"},
      {k: "mjesto", l: "Odakle obitelj potječe", t: "text", ph: "npr. Imotski"},
      {k: "jelo", l: "Obiteljsko blagdansko jelo", t: "text", ph: "npr. sarma"},
      {k: "kuhar", l: "Tko najbolje kuha", t: "text", ph: "npr. teta Ana"},
      {k: "unuci", l: "Koliko je unučadi", t: "num", ph: "npr. 7"},
      {k: "vjencanje", l: "Godina vjenčanja bake i djeda", t: "year", ph: "npr. 1962"}
    ],
    q: v => [
      upis("Tko je najstariji član obitelji " + v.obitelj + "?", v.najstariji),
      numQ("Koliko godina ima najstariji član obitelji?", v.god, [-2, 2, -5, 3]),
      upis("Iz kojeg mjesta potječe obitelj " + v.obitelj + "?", v.mjesto),
      upis("Koje se jelo kod nas uvijek sprema za blagdane?", v.jelo),
      upis("Tko u obitelji najbolje kuha?", v.kuhar),
      numQ("Koliko unučadi ima obitelj?", v.unuci, [-1, 1, 2, -2]),
      numQ("Koje su se godine vjenčali baka i djed?", v.vjencanje, [-2, 2, -5, 3])
    ],
    cats: ["hrvatska", "hrana", "cinjenice"]
  }
};
})();
