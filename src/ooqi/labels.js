// Inglizcha belgilarning o'zbekcha nomlari
export const POS = {
  noun: "ot", verb: "fe'l", adj: "sifat", adv: "ravish", prep: "predlog", pron: "olmosh", conj: "bog'lovchi",
  det: "aniqlovchi", intj: "undov", num: "son", phrase: "ibora", prep_phrase: "ibora", proverb: "maqol",
  particle: "yuklama", article: "artikl", contraction: "qisqartma",
};

export const TAGS = {
  informal: "so'zlashuv", colloquial: "so'zlashuv", formal: "rasmiy", slang: "jargon", literary: "adabiy",
  figuratively: "ko'chma", idiomatic: "ibora", countable: "sanaladigan", cu: "sanaladigan ham, sanalmaydigan ham", uncountable: "sanalmaydigan",
  transitive: "o'timli", intransitive: "o'timsiz", ambitransitive: "o'timli/o'timsiz", British: "Britaniya", UK: "Britaniya",
  US: "Amerika", humorous: "hazil", dated: "eskirgan", rare: "kam ishlatiladi", euphemistic: "yumshatilgan",
  "plural-only": "faqat ko'plik", "singular-only": "faqat birlik", ergative: "ergativ",
};
// So'z ma'nosini tushunishga yordam bermaydigan belgilar ko'rsatilmaydi
export const HIDE_TAGS = new Set(["usually", "with-on", "vulgar", "derogatory", "offensive"]);

export const LEVEL_INFO = {
  A1: "Boshlang'ich", A2: "Elementar", B1: "O'rta", B2: "O'rtadan yuqori", C1: "Yuqori", C2: "Mukammal",
};

export const FORM_TAGS = {
  "past": "o'tgan zamon", "participle past": "3-shakl (V3)", "past participle": "3-shakl (V3)", "participle present": "-ing shakli",
  "present participle": "-ing shakli", "present third-person singular": "u/u (he/she) shakli", "plural": "ko'plik",
  "comparative": "qiyosiy daraja", "superlative": "orttirma daraja", "present": "hozirgi zamon",
};
export function formTag(t) {
  const k = String(t || "").replace(/form-of/g, "").replace(/\s+/g, " ").trim();
  if (FORM_TAGS[k]) return FORM_TAGS[k];
  if (/participle/.test(k) && /past/.test(k)) return "3-shakl (V3)";
  if (/participle/.test(k) && /present/.test(k)) return "-ing shakli";
  if (/past/.test(k)) return "o'tgan zamon";
  if (/plural/.test(k)) return "ko'plik";
  if (/third-person|present/.test(k)) return "he/she shakli";
  if (/comparative/.test(k)) return "qiyosiy daraja";
  if (/superlative/.test(k)) return "orttirma daraja";
  return k;
}
