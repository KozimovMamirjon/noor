// So'z shakllari: manbadagi xato va sheva shakllari ("goed", "thunk", "payed") ko'rsatilmaydi.
// Noto'g'ri fe'llar qo'lda tuzilgan jadvaldan olinadi: "fe'l V2 V3", variantlar "/" bilan.
import { formTag } from "./labels.js";

const IRREGULAR = Object.fromEntries(`
arise arose arisen|awake awoke awoken|be was/were been|bear bore borne/born|beat beat beaten|become became become|begin began begun|bend bent bent|bet bet bet|bid bid bid|bind bound bound|bite bit bitten|bleed bled bled|blow blew blown|break broke broken|breed bred bred|bring brought brought|broadcast broadcast broadcast|build built built|burn burned/burnt burned/burnt|burst burst burst|buy bought bought|cast cast cast|catch caught caught|choose chose chosen|cling clung clung|come came come|cost cost cost|creep crept crept|cut cut cut|deal dealt dealt|dig dug dug|dive dived/dove dived|do did done|draw drew drawn|dream dreamed/dreamt dreamed/dreamt|drink drank drunk|drive drove driven|dwell dwelt/dwelled dwelt/dwelled|eat ate eaten|fall fell fallen|feed fed fed|feel felt felt|fight fought fought|find found found|flee fled fled|fling flung flung|fly flew flown|forbid forbade forbidden|forecast forecast forecast|forget forgot forgotten|forgive forgave forgiven|freeze froze frozen|get got got/gotten|give gave given|go went gone|grind ground ground|grow grew grown|have had had|hear heard heard|hide hid hidden|hit hit hit|hold held held|hurt hurt hurt|keep kept kept|kneel knelt/kneeled knelt/kneeled|know knew known|lay laid laid|lead led led|lean leaned/leant leaned/leant|leap leapt/leaped leapt/leaped|learn learned/learnt learned/learnt|leave left left|lend lent lent|let let let|light lit/lighted lit/lighted|lose lost lost|make made made|mean meant meant|meet met met|mow mowed mown/mowed|offset offset offset|pay paid paid|prove proved proved/proven|put put put|quit quit quit|read read read|rid rid rid|ride rode ridden|ring rang rung|rise rose risen|run ran run|saw sawed sawn/sawed|say said said|see saw seen|seek sought sought|sell sold sold|send sent sent|set set set|sew sewed sewn/sewed|shake shook shaken|shed shed shed|shine shone/shined shone/shined|shoot shot shot|show showed shown/showed|shrink shrank shrunk|shut shut shut|sing sang sung|sink sank sunk|sit sat sat|slay slew slain|sleep slept slept|slide slid slid|sling slung slung|slit slit slit|smell smelled/smelt smelled/smelt|sow sowed sown/sowed|speak spoke spoken|speed sped/speeded sped/speeded|spell spelled/spelt spelled/spelt|spend spent spent|spill spilled/spilt spilled/spilt|spin spun spun|spit spat/spit spat/spit|split split split|spoil spoiled/spoilt spoiled/spoilt|spread spread spread|spring sprang sprung|stand stood stood|steal stole stolen|stick stuck stuck|sting stung stung|stink stank stunk|stride strode stridden|strike struck struck|string strung strung|strive strove/strived striven/strived|swear swore sworn|sweep swept swept|swell swelled swollen/swelled|swim swam swum|swing swung swung|take took taken|teach taught taught|tear tore torn|tell told told|think thought thought|throw threw thrown|thrust thrust thrust|tread trod trodden|undergo underwent undergone|understand understood understood|upset upset upset|wake woke woken|wear wore worn|weave wove woven|weep wept wept|win won won|wind wound wound|wring wrung wrung|write wrote written
`.trim().split("|").map((x) => { const [w, a, b] = x.split(" "); return [w, [a.split("/"), b.split("/")]]; }));
const PREFIX = /^(over|under|out|up|mis|un|re|fore|with|inter)(.{2,})$/;
const REGULAR = new Set(["relay", "outfit", "interlay"]); // o'xshaydi, lekin to'g'ri fe'l
const BAD = /alternative|dialect|obsolete|archaic|nonstandard|rare|uncommon/;

export function irregular(word) {
  if (IRREGULAR[word]) return IRREGULAR[word];
  const m = PREFIX.exec(word);
  if (!m || REGULAR.has(word) || !IRREGULAR[m[2]]) return null;
  return IRREGULAR[m[2]].map((l) => l.map((f) => m[1] + f));
}

const V2 = "o'tgan zamon (V2)", V3 = "3-shakl (V3)", V23 = "o'tgan zamon va 3-shakl (V2, V3)";
// → [{ f: "learned / learnt", w: "learned", t: "o'zbekcha nomi" }]
export function cleanForms(word, pos, fm) {
  const ok = (fm || []).filter((f) => f.f && f.f !== "-" && !/[('\s]see\b|'d$/.test(f.f) && !BAD.test(f.t || ""));
  const row = (list, t) => (list.length ? [{ f: list.join(" / "), w: list[0], t }] : []);
  const pick = (re, not) => [...new Set(ok.filter((f) => re.test(f.t) && !(not && not.test(f.t))).map((f) => f.f))];
  if (pos === "verb") {
    if (word === "be") return [...row(["am", "is", "are"], "hozirgi zamon"), ...row(["being"], "-ing shakli"), ...row(["was", "were"], V2), ...row(["been"], V3)];
    const irr = irregular(word);
    const ed = (l) => { const r = l.filter((f) => /ed$/.test(f)); return r.length ? r : l; };
    const past = ed(pick(/past/, /participle|imperative/)), part = ed(pick(/participle.*past|past.*participle/));
    let [a, b] = irr || [past.length ? past : part, part.length ? part : past];
    a = a.slice(0, 2); b = b.slice(0, 2);
    const out = [...row(pick(/present/, /participle/).slice(0, 1), "he / she / it bilan"), ...row(pick(/participle.*present|present.*participle/).slice(0, 2), "-ing shakli")];
    if (word === "lie") return [...out, ...row(["lay"], "yotmoq: V2"), ...row(["lain"], "yotmoq: V3"), ...row(["lied"], "yolg'on gapirmoq: V2, V3")];
    return [...out, ...(a.join() === b.join() ? row(a, V23) : [...row(a, V2), ...row(b, V3)])];
  }
  const groups = new Map();
  for (const f of ok) { const t = formTag(f.t); if (!groups.has(t)) groups.set(t, []); if (!groups.get(t).includes(f.f)) groups.get(t).push(f.f); }
  return [...groups].flatMap(([t, l]) => { const short = l.filter((f) => !/^(more|most) /.test(f)); return row((short.length ? short : l).slice(0, 2), t); });
}
