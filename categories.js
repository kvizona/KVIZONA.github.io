// Popis kategorija i razreda. Ključevi moraju odgovarati onima u schema.sql.
window.KVIZONA_CATS = {
  povijest:{n:"Povijest",i:"🏛️"}, geografija:{n:"Geografija",i:"🌍"}, umjetnost:{n:"Umjetnost",i:"🎨"},
  sport:{n:"Sport",i:"⚽"}, znanost:{n:"Znanost",i:"🔬"}, hrvatska:{n:"Hrvatska",i:"🇭🇷"},
  film:{n:"Film i TV",i:"🎬"}, glazba:{n:"Glazba",i:"🎵"}, mitologija:{n:"Mitologija i književnost",i:"📖"}, hrana:{n:"Hrana i piće",i:"🍽️"}, zastave:{n:"Zastave svijeta",i:"🏳️"}
};
window.KVIZONA_SCHOOL = {
  s12:{n:"1. i 2. razred",i:"🧸"}, s34:{n:"3. i 4. razred",i:"📚"}, s56:{n:"5. i 6. razred",i:"🧭"},
  s78:{n:"7. i 8. razred",i:"🧪"}, ss12:{n:"1. i 2. srednje",i:"🎓"}, ss34:{n:"3. i 4. srednje",i:"📝"}
};
// Teže kategorije za ljubitelje serijala (ne ulaze u dnevni izazov ni miks).
window.KVIZONA_FAN = {
  hp:{n:"Harry Potter",i:"⚡"}, tolkien:{n:"Tolkien · Gospodar prstenova",i:"💍"}, nogomet:{n:"Nogomet",i:"⚽"},
  domace:{n:"Domaće serije i filmovi",i:"📺"}, marvel:{n:"Marvel",i:"🦸"}, starwars:{n:"Ratovi zvijezda",i:"🌌"}, pokemon:{n:"Pokémon",i:"🎮"}, ww2:{n:"Drugi svjetski rat",i:"🎖️"}, f1:{n:"Formula 1",i:"🏎️"}, kosarka:{n:"Košarka",i:"🏀"}, rukomet:{n:"Rukomet",i:"🤾"}, disney:{n:"Disney i Pixar",i:"🏰"}, got:{n:"Igra prijestolja",i:"🐉"}
};
// Tematski kvizovi (blagdani, posebni datumi).
window.KVIZONA_THEME = {
  bozic:{n:"Božić i Advent",i:"🎄"}, domovina:{n:"Domovina i državnost",i:"🛡️"}, uskrs:{n:"Uskrs",i:"🐣"}, majstori:{n:"Majstori",i:"🔧"},
  jezik:{n:"Hrvatski jezik",i:"🗣️"}, zivotinje:{n:"Životinje",i:"🐾"}, svemir:{n:"Svemir",i:"🚀"}, crtici:{n:"Crtići i djetinjstvo",i:"📺"},
  tech:{n:"Tehnologija i internet",i:"💻"}, dino:{n:"Dinosauri",i:"🦖"}, domglazba:{n:"Domaća glazba",i:"🎤"}, mozgalice:{n:"Mozgalice",i:"🧩"},
  biljke:{n:"Biljke i priroda",i:"🌱"}, igre:{n:"Videoigre",i:"🎮"}, cinjenice:{n:"Neobične činjenice",i:"😲"}, zenski:{n:"Ženski kutak",i:"👗"},
  novac:{n:"Novac i ekonomija",i:"💶"}, zdravlje:{n:"Zdravlje i tijelo",i:"🩺"}, jezici:{n:"Strani jezici",i:"🌍"}, engleski:{n:"Engleski jezik",i:"🇬🇧"}, matura:{n:"Državna matura",i:"🎓"}, osnovna:{n:"Osnovna škola",i:"🏫"}, automoto:{n:"Auto-moto",i:"🚗"}, povezano:{n:"Sve je povezano",i:"🔗"}, olimpijske:{n:"Olimpijske igre",i:"🏅"}, gastro:{n:"Hrvatska vina i gastronomija",i:"🍷"}
};
// Moj kraj: lokalne kategorije.
window.KVIZONA_LOCAL = {
  zagreb:{n:"Zagreb",i:"🏙️"}, dalmacija:{n:"Dalmacija",i:"⛵"}, slavonija:{n:"Slavonija i Baranja",i:"🌾"},
  istra:{n:"Istra i Kvarner",i:"⚓"}, zagorje:{n:"Zagorje i sjever",i:"🏰"}, lika:{n:"Lika i Gorski kotar",i:"🌲"}
};

// Skupine (podkategorije) na početnoj stranici. Redoslijed ovdje = redoslijed na stranici.
// Kategorija koja nije ni u jednoj skupini prikazuje se u skupini „Ostalo”.
window.KVIZONA_GROUPS = [
  {id:"opce", n:"Opće znanje", i:"🧠", open:true, cats:["povijest","geografija","umjetnost","sport","znanost","hrvatska","film","glazba","mitologija","hrana","zastave","povezano"]},
  {id:"znanost", n:"Znanost i priroda", i:"🔬", cats:["svemir","zivotinje","biljke","dino","tech","zdravlje"]},
  {id:"zabava", n:"Zabava", i:"🎭", cats:["crtici","igre","domglazba","cinjenice","mozgalice"]},
  {id:"sportfan", n:"Sport za fanove", i:"🏆", cats:["olimpijske","nogomet","kosarka","rukomet","f1","automoto"]},
  {id:"fan", n:"Za prave fanove", i:"🔮", cats:["hp","tolkien","got","marvel","starwars","pokemon","disney","domace","ww2"]},
  {id:"hr", n:"Hrvatska i moj kraj", i:"🇭🇷", cats:["domovina","gastro","zagreb","dalmacija","slavonija","istra","zagorje","lika"]},
  {id:"jezici", n:"Jezici", i:"🗣️", cats:["jezik","engleski","jezici"]},
  {id:"blagdani", n:"Blagdani", i:"🎄", cats:["bozic","uskrs"]},
  {id:"zivot", n:"Život i hobiji", i:"💼", cats:["zenski","majstori","novac"]},
  {id:"ispiti", n:"Matura i nacionalni ispiti", i:"🎓", cats:["matura","osnovna"]},
  {id:"skola", n:"Škola po razredima", i:"🎒", cats:["s12","s34","s56","s78","ss12","ss34"]}
];
