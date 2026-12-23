// Qidiruv uchun so'zni bir xil ko'rinishga keltirish (baza qurilishida ham, ilovada ham ishlatiladi)
const APOS = /[ʻʼ’‘`´]/g;

// o'zbek kirill → lotin
const CYR = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts", ч: "ch", ш: "sh", ъ: "'", ь: "", э: "e", ю: "yu", я: "ya", ў: "o'", қ: "q", ғ: "g'", ҳ: "h" };

function norm(s) {
  return String(s || "").toLowerCase().replace(APOS, "'").replace(/\s+/g, " ").trim();
}
// apostrof, defis va bo'shliqsiz — xato yozilganda ham topish uchun
function loose(s) {
  return norm(s).replace(/[' \-.]/g, "");
}
function isCyr(s) { return /[а-яёўқғҳ]/i.test(s); }
function isUzCyr(s) { return /[ўқғҳ]/i.test(s); }
function cyrToLat(s) {
  return norm(s).split("").map((c) => (c in CYR ? CYR[c] : c)).join("");
}
module.exports = { norm, loose, isCyr, isUzCyr, cyrToLat };
