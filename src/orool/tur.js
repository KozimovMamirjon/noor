// Qo'shiqning turi → manzara. Tartib: o'zingiz tanlagani, nomi va ijrochisidagi so'zlar, ovozining o'zi (tovush), bo'lmasa karvon.
// Yandex Music qo'shiqning janrini Windows'ga aytmaydi, nomini internetga yuborib so'ramaymiz: shuning uchun taxmin, adashsa bitta bosishda almashadi.
const tek = (t) => (" " + String(t || "") + " ").toLowerCase().replace(/[ʻʼ‘’`´ʹ]/g, "'").replace(/ё/g, "е").replace(/[^\p{L}\p{N}'\/&-]+/gu, " ").replace(/ '|' /g, " ");
// "so'z*" boshi mos kelsa yetadi, yulduzchasiz to'liq so'z. n: faqat nomida qidiriladi, a: ijrochida
const LUGAT = [
  ["qurbaqa", { n: "bolalar* bolajon* bog'cha* multfilm* ertak* quyoncha* kids children nursery детск* мульт* песенк*|baby shark|для детей" }],
  ["toy", { n: "to'y* kelin* kuyov* nikoh* bazm* raqs* o'yin* lazgi* tanovar* tantana* wedding party disco dance dancing свадь* свадеб* танцуй* дискотек* лезгинк*|yor yor|yor-yor|uz lazgi" }],
  ["qushlar", { n: "piano* pianino* violin* cello* sonata* nocturne* symphony* concerto* orchestra* instrumental* prelude* etude* waltz* minuet* fugue* adagio* acoustic cholg'u* kuyi kuylar* пиан* соната* ноктюрн* вальс* симфон* оркестр* инструментал*|op \\d+|no \\d+ in", a: "chopin mozart bach beethoven einaudi yiruma debussy satie vivaldi tchaikovsky rachmaninoff liszt schubert zimmer orchestra* philharmonic* symphony шопен моцарт бах бетховен чайковск* рахманинов* вивальди|yann tiersen|ólafur arnalds|max richter|yuliya kotskaya" }],
  ["raketa", { n: "remix* mix edm techno house trance phonk* electro* synthwave* dubstep* rave ремикс* фонк* техно|bass boosted|extended mix|sped up|speed up", a: "avicii marshmello kygo deadmau5 skrillex tiesto tiësto zedd dj|daft punk|alan walker|calvin harris|david guetta|martin garrix" }],
  ["shahar", { n: "rap reper* hiphop trap drill freestyle cypher рэп* реп хип-хоп hip-hop|hip hop", a: "eminem drake miyagi macan oxxxymiron баста скриптонит морген* morgenshtern tupac 2pac|kendrick lamar|50 cent|travis scott|snoop dogg|andy panda|jah khalib|kanye west|jay-z" }],
  ["boron", { n: "rock metal punk hardcore bo'ron* рок метал буря|heavy metal", a: "metallica nirvana queen rammstein skillet slipknot ac/dc aerosmith scorpions evanescence кино ария цой muse|linkin park|imagine dragons|system of a down|three days grace|guns n|green day|foo fighters|король и шут|би-2" }],
  ["karvon", { n: "maqom* shashmaqom* munojot* milliy xalq folk* ethnic* oriental* dutor* tanbur* g'ijjak* surnay* karvon* sahro* cho'l* desert caravan sahara восточн* народн* караван*", a: "maqom* folk* ansambl* ансамбл*|sherali jo'rayev|munojot yo'lchiyeva|ortiq otajonov|ma'murjon uzoqov|turgun alimatov|nasiba abdullayeva" }],
  ["kit", { n: "uyqu* allalar* sleep* lullaby* ambient* meditation* relax* dream* ocean* sea underwater dengiz* сон сны спать колыбельн* медитац* океан* море дельфин* кит киты|alla aytay|white noise|deep focus" }],
  ["poyezd", { n: "lofi lo-fi chill* night* midnight* road* drive driving train* highway tun tunda tungi kecha* yo'l* poyezd* slowed ночь ночи ночн* дорог* поезд* трасс*|lo fi|slowed reverb" }],
  ["bulbul", { n: "sevgi* sevaman* sevdim* sevib* sevar* muhabbat* ishq* oshiq* yurak* yor yorim* jonim* qalb* hijron* sog'inch* sog'indi* bulbul* gulim* go'zal* love* heart* kiss* darling любо* любл* люби* сердц* сердеч* нежн* поцелу*" }],
].map(([id, q]) => [id, ...["n", "a"].map((k) => { const [s, ...ib] = (q[k] || "").split("|"); const l = [...s.split(" ").filter(Boolean).map((x) => (x.endsWith("*") ? x.slice(0, -1) + "[\\p{L}']*" : x)), ...ib]; return l.length ? new RegExp(` (?:${l.join("|")}) `, "u") : null; })]);
export function sozdan(m) {
  const n = tek(m.t), a = tek(m.a); for (const [id, N, I] of LUGAT) if ((N && N.test(n)) || (I && I.test(a))) return id; return null;
}
// q: { k: kuch dB, b: bas %, o: o'rta %, t: tepa %, f: tinch va baland joyi farqi dB, z: bir soniyadagi zarb } — 10 soniya eshitilgani
export function tovushdan(q) {
  if (!q || !(q.k > -60)) return null; const { k, b, t, f, z } = q;
  if (f >= 24) return "poyezd"; // orasi jim bo'lib turadi: gapirilyapti (dars, suhbat), musiqa emas
  if (b >= 40) return t >= 5 && z >= 5 ? "raketa" : "shahar"; // bas ustun: elektron yoki rap
  if (t < 3.2 && b < 14) return k < -27 && z < 4.5 ? "kit" : "qushlar"; // sof o'rta tovush: pianino, cholg'u
  if (k > -15 && f < 9 && t >= 7) return "boron"; // baland, zich, yorqin: gitara
  if (b >= 22) return z >= 5.5 ? "raketa" : "poyezd";
  if (z >= 6.5) return "toy"; if (k < -24 && z < 4) return "bulbul"; return "karvon";
}
export const kalit = (t) => tek(t).trim();
// Eshitgan qo'shiqlaringiz ro'yxati diskda qolmasin: nomining o'rniga qisqa raqami saqlanadi
export const raqam = (m) => { let h = 2166136261; for (const c of kalit(m.a) + "|" + kalit(m.t)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36); };
