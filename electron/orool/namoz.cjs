// Namoz vaqtlari: kompyuterning o'zida hisoblanadi (quyosh holati formulasi). Asr hanafiy bo'yicha (soya 2 barobar).
// Burchak va tuzatishlar Toshkentning e'lon qilingan jadvaliga moslangan: scripts/orool/tekshir.cjs solishtiradi.
const SHAHAR = {
  Toshkent: [41.311, 69.24], Andijon: [40.783, 72.344], Buxoro: [39.768, 64.456], "Farg‘ona": [40.389, 71.783], Guliston: [40.49, 68.784], Jizzax: [40.116, 67.842],
  Namangan: [40.998, 71.673], Navoiy: [40.084, 65.379], Nukus: [42.453, 59.61], Qarshi: [38.86, 65.789], "Qo‘qon": [40.529, 70.943], Samarqand: [39.654, 66.96], Termiz: [37.224, 67.278], Urganch: [41.55, 60.633],
};
const NOM = ["Bomdod", "Quyosh", "Peshin", "Asr", "Shom", "Xufton"], TUZ = [0, 0, 0, 0, 3.8, 0];
const R = Math.PI / 180, sin = (d) => Math.sin(d * R), cos = (d) => Math.cos(d * R), tan = (d) => Math.tan(d * R);

function daqiqalar(sana, shahar, { bomdod = 15.5, xufton = 15.5, tuz = TUZ, tz = 5 } = {}) {
  const [lat, lng] = SHAHAR[shahar] || SHAHAR.Toshkent;
  const kun = Date.UTC(sana.getFullYear(), sana.getMonth(), sana.getDate()) / 864e5 + 2440587.5 - 2451545 + 0.3;
  const g = 357.529 + 0.98560028 * kun, q = 280.459 + 0.98564736 * kun, L = q + 1.915 * sin(g) + 0.02 * sin(2 * g), e = 23.439 - 0.00000036 * kun;
  const dec = Math.asin(sin(e) * sin(L)) / R; let ra = Math.atan2(cos(e) * sin(L), cos(L)) / R / 15, eq = q / 15 - ra; eq = ((eq + 12) % 24 + 24) % 24 - 12;
  const tush = 12 + tz - lng / 15 - eq;
  const yoy = (h) => Math.acos((sin(h) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec))) / R / 15;
  const asr = Math.atan(1 / (2 + tan(Math.abs(lat - dec)))) / R;
  return [tush - yoy(-bomdod), tush - yoy(-0.833), tush, tush + yoy(asr), tush + yoy(-0.833), tush + yoy(-xufton)].map((h, i) => h * 60 + tuz[i]);
}
function vaqtlar(sana, shahar) {
  const boshi = new Date(sana.getFullYear(), sana.getMonth(), sana.getDate()).getTime();
  return daqiqalar(sana, shahar).map((m, i) => ({ n: NOM[i], at: boshi + Math.round(m) * 6e4 }));
}
module.exports = { vaqtlar, daqiqalar, SHAHAR, NOM };
