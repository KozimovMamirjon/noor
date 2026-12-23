// O'zbek Wiktionary dump → ru.ndjson (RU→UZ maqolalar) + uz.ndjson (o'zbek so'zlar: izoh, EN/RU tarjimalar)
// Ishlatish: node scripts/lugat/build-uz.cjs <raw papka> <build papka>
const fs = require("fs");
const path = require("path");
const readline = require("readline");

const RAW = process.argv[2];
const OUT = process.argv[3];

const ent = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#039;/g, "'");
// o'zbekcha apostroflarni bir xil ko'rinishga keltiramiz
const uzNorm = (s) => s.replace(/[ʻʼ’‘`´]/g, "'");

// ichma-ich shablonlarni yoyamiz: {{izoh|мн. {{tarjmisoli|}}~ы }} → {{izoh|мн. ~ы }}; {{tarjmisoli|a {{izoh|b}} c}} → {{tarjmisoli|a (b) c}}
function flat(s) {
  let t = s, p;
  do { p = t; t = t.replace(/\{\{izoh\|([^{}]*)\{\{(?:tarjmisoli|izoh)\|([^{}]*)\}\}/g, "{{izoh|$1$2").replace(/\{\{tarjmisoli\|([^{}]*)\{\{izoh\|([^{}]*)\}\}/g, "{{tarjmisoli|$1($2)"); } while (t !== p);
  return t;
}
const paren = (s) => s.replace(/\{\{izoh\|\s*([^{}]*?)\s*\}\}/g, (_, x) => (x ? "(" + x + ") " : ""));

function plain(s) {
  let t = s;
  t = t.replace(/\{\{(?:ajrat|b)\|([^{}|]*)\}\}/g, "$1");
  t = t.replace(/\{\{izoh\|([^{}]*)\}\}/g, "($1)");
  t = t.replace(/\{\{[^{}]*\}\}/g, "");
  t = t.replace(/\{\{[^{}]*\}\}/g, "");
  t = t.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1");
  t = t.replace(/<\/?br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "");
  t = t.replace(/'''?/g, "");
  // juftini yo'qotgan belgilar qoldig'i
  t = t.replace(/\{\{\s*[^\s{}|]*\|/g, "").replace(/\{\{|\}\}|\[\[|\]\]/g, "").replace(/\(\s*\)/g, "").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
  return uzNorm(t).replace(/\s+/g, " ").replace(/\s([;,.])/g, "$1").trim();
}

function section(text, name) {
  const re = new RegExp("=+\\s*" + name + "\\s*=+\\n([\\s\\S]*?)(?=\\n=+[^=\\n]+=+\\n|$)");
  const m = text.match(re);
  return m ? m[1] : "";
}

// RU maqola: "<b>книг/а </b>{{izoh|ж}}1</b> [[kitob]]; {{tarjmisoli|интересная ~а}} qiziq kitob; ... <b>2</b> ..."
function parseRu(word, body) {
  body = flat(body);
  const stem = (body.match(/<b>\s*([^<]*?)\/[^<]*<\/b>/) || [])[1];
  let txt = body.replace(/<b>\s*[^<]*?\/[^<]*<\/b>/, "");
  // sarlavha bo'laksiz ham keladi: <b>[[зуб]] </b>{{izoh|ж}}
  txt = txt.replace(/^\s*<b>\s*(?!\d)[^<]*<\/b>/, "");
  const gram = (txt.match(/^\s*\{\{izoh\|([^}]*)\}\}/) || [])[1];
  txt = paren(txt.replace(/^\s*\{\{izoh\|[^}]*\}\}/, "")).replace(/~/g, () => stem || word);
  // sonli bo'laklar
  const parts = txt.split(/<b>\s*\d+\s*<\/b>|(?:^|\s)\d+<\/b>/).map((x) => x.trim()).filter((x) => x.replace(/<[^>]+>/g, "").trim());
  const senses = [];
  for (const p of parts) {
    const ex = [];
    let main = p;
    const exRe = /\{\{tarjmisoli\|([^{}]*)\}\}\s*([^;{]*)/g;
    let m;
    while ((m = exRe.exec(p))) {
      let ru = plain(m[1]).replace(/~/g, stem || word);
      const uz = plain(m[2]);
      ru = ru.replace(/^\*\s*/, "");
      if (ru && /[a-z']{2}/i.test(uz)) ex.push({ ru, uz });
    }
    main = p.split("{{tarjmisoli")[0];
    const uz = plain(main).replace(/[;:]\s*$/, "").replace(/^\/\/\s*/, "");
    if (!uz && !ex.length) continue;
    senses.push({ uz, ex: ex.slice(0, 10) });
  }
  // birinchi bo'lak faqat ruscha shakl bo'lsa ("глаза") — bu ma'no emas
  if (senses.length > 1 && !senses[0].ex.length && /[а-яё]/i.test(senses[0].uz) && !/[a-z]/i.test(senses[0].uz)) senses.shift();
  return { gram: gram ? plain(gram) : undefined, senses };
}

function parseUz(word, text) {
  const out = { w: uzNorm(word) };
  const mean = section(text, "Maʼnosi");
  const defs = [];
  for (const line of mean.split("\n")) {
    const m = line.match(/^(#+)\s*(.*)$/);
    if (!m) continue;
    const ex = [];
    const exRe = /\{\{misol\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}/g;
    let e;
    while ((e = exRe.exec(m[2]))) { const inner = e[1].replace(/\{\{(?:ajrat|b)\|([^{}|]*)\}\}/g, "$1"); const t = plain(inner.split("|")[0]); if (t) ex.push(t); }
    const d = plain(m[2].replace(exRe, ""));
    const d2 = d.replace(/\.{2,}$/, "."); if (d2 || ex.length) defs.push({ d: d2, ex: ex.slice(0, 3), sub: m[1].length > 1 || undefined });
  }
  if (defs.length) out.def = defs.slice(0, 20);
  // inglizcha tarjimalar
  const en = new Set();
  const enRe = /\{\{en\}\}\s*:\s*([^\n]*)/g;
  let m;
  while ((m = enRe.exec(text))) for (const w of m[1].matchAll(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g)) if (/^[a-zA-Z' -]+$/.test(w[1])) en.add(w[1].trim());
  if (en.size) out.en = [...en].slice(0, 12);
  // ruscha maqola (O'TIL bo'yicha UZ→RU)
  const ruM = text.match(/\|\s*ru\s*=\s*'''[^']*'''\s*<br\s*\/?>([\s\S]*?)\n\}\}/);
  if (ruM) {
    const body = paren(flat(ruM[1])).replace(/~/g, word);
    const parts = body.split(/'''\s*\d+\s*'''/).map((x) => x.trim()).filter(Boolean);
    const senses = [];
    for (const p of parts) {
      const ex = [];
      const exRe = /\{\{tarjmisoli\|([^{}]*)\}\}\s*([^;{]*)/g;
      let x;
      while ((x = exRe.exec(p))) { const uz = plain(x[1]).replace(/~/g, word); const ru = plain(x[2]); if (uz && ru) ex.push({ uz, ru }); }
      const ru = plain(p.split("{{tarjmisoli")[0]).replace(/[;:]\s*$/, "").replace(/^\/\/\s*/, "");
      if (ru || ex.length) senses.push({ ru, ex: ex.slice(0, 8) });
    }
    if (senses.length) out.ruA = senses.slice(0, 15);
  } else {
    const simple = text.match(/\|\s*ru\s*=\s*([^\n|]*)/);
    if (simple) { const r = plain(simple[1]); if (r) out.ruA = [{ ru: r, ex: [] }]; }
  }
  return out.def || out.en || out.ruA ? out : null;
}

async function main() {
  const ruOut = fs.createWriteStream(path.join(OUT, "ru.ndjson"));
  const uzOut = fs.createWriteStream(path.join(OUT, "uz.ndjson"));
  const st = { pages: 0, ru: 0, uz: 0 };
  const rl = readline.createInterface({ input: fs.createReadStream(path.join(RAW, "uzwikt.xml"), "utf8"), crlfDelay: Infinity });
  let title = null, ns = null, buf = null;
  for await (const line of rl) {
    if (buf !== null) {
      const end = line.indexOf("</text>");
      if (end >= 0) { buf.push(line.slice(0, end)); handle(title, ns, ent(buf.join("\n"))); buf = null; }
      else buf.push(line);
      continue;
    }
    let m;
    if ((m = line.match(/<title>(.*)<\/title>/))) { title = ent(m[1]); continue; }
    if ((m = line.match(/<ns>(\d+)<\/ns>/))) { ns = m[1]; continue; }
    const t = line.indexOf("<text");
    if (t >= 0) {
      const start = line.indexOf(">", t) + 1;
      const end = line.indexOf("</text>", start);
      if (end >= 0) handle(title, ns, ent(line.slice(start, end)));
      else buf = [line.slice(start)];
    }
  }
  function handle(title, ns, text) {
    st.pages++;
    if (ns !== "0" || !title || text.startsWith("#REDIRECT") || text.startsWith("#YOʻNALTIRISH")) return;
    if (/\{\{-ru-\}\}/.test(text) && /[а-яё]/i.test(title)) {
      const body = section(text, "Maʼnosi");
      if (!body.trim()) return;
      const r = parseRu(title, body);
      if (!r.senses.length) {
        const tr = [...section(text, "Tarjimalari").matchAll(/\[\[([^\]|]*)\]\]/g)].map((x) => uzNorm(x[1]));
        if (!tr.length) return;
        r.senses = [{ uz: tr.join(", "), ex: [] }];
      }
      ruOut.write(JSON.stringify({ w: title, gram: r.gram, s: r.senses }) + "\n");
      st.ru++;
    } else if (/\{\{-uz-\}\}/.test(text) && /^[a-zA-Zʻʼ'’‘ -]+$/.test(title)) {
      const u = parseUz(title, text);
      if (u) { uzOut.write(JSON.stringify(u) + "\n"); st.uz++; }
    }
  }
  ruOut.end(); uzOut.end();
  console.log(JSON.stringify(st));
}
main();
