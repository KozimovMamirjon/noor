// up-1N.json tekshiruvi: shakl, kirill, o'zini o'zi tavsiya qilish; "--fix" kuchsiz juftlarni olib tashlaydi
const fs = require("fs"); const dir = "lugat-data/curated/";
const DROP = { athlete: ["contender"], foreigner: ["expatriate"], fashion: [], starvation: ["famine"], sky: ["firmament"], destiny: ["kismet"], scientific: ["empirical"], killing: ["slaughter"], thickness: ["viscosity"], orator: ["rhetorician"], planet: ["celestial body"], member: ["associate"], gun: ["handgun"], astronaut: ["cosmonaut"], layabout: ["shirker"], subplot: ["secondary storyline"], driver: ["operator"], booking: ["advance arrangement"], evacuation: ["withdrawal"], baby: ["babe in arms"], retard: null, aborigine: null, in: null, rape: null, sex: null, bra: null, handicapped: null };
const POS = new Set(["noun", "verb", "adj", "adv", "prep", "conj", "pron", "det", "intj", "num"]);
let words = 0, senses = 0, bad = [], cut = 0; const exs = new Map();
for (const f of fs.readdirSync(dir).filter((f) => /^up-1\d\.json$/.test(f))) {
  const j = JSON.parse(fs.readFileSync(dir + f, "utf8")); 
  for (const [w, v] of Object.entries(j)) {
    if (DROP[w] === null) { delete j[w]; cut++; continue; }
    j[w] = v.filter((m) => {
      const up0 = m.up.length; m.up = m.up.filter((u) => u.toLowerCase() !== w && !(DROP[w] || []).includes(u)); cut += up0 - m.up.length;
      if (!POS.has(m.pos) || /[А-Яа-я]/.test(JSON.stringify(m)) || !m.uz || !m.ex) { bad.push(w + ":" + m.pos); return false; }
      // misol o'chirilgan so'zga tayangan bo'lsa, misolni ham olib tashlaymiz
      const st = (x) => x.toLowerCase().split(" ").map((y) => y.slice(0, Math.max(3, y.length - 3)));
      if (up0 !== m.up.length && !m.up.some((u) => m.ex.toLowerCase().includes(st(u)[0]))) delete m.ex;
      if (m.ex) exs.set(m.ex, (exs.get(m.ex) || 0) + 1);
      return m.up.length;
    });
    if (!j[w].length) { delete j[w]; continue; }
    words++; senses += j[w].length;
  }
  if (process.argv.includes("--fix")) fs.writeFileSync(dir + f, "{\n" + Object.entries(j).map(([w, v]) => JSON.stringify(w) + ":" + JSON.stringify(v)).join(",\n") + "\n}\n");
}
console.log({ words, senses, cut, bad: bad.length, takror: [...exs.values()].filter((n) => n > 1).length }, bad.slice(0, 20).join(" "));
