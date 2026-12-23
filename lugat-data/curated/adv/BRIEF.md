# Task: complete the advanced (B1–C2) part of an English→Uzbek learner dictionary
Reader: an Uzbek teenager preparing for an English olympiad (essays, speaking, vocabulary papers). Correctness beats coverage.

INPUT: a text file, one word per line: `word | level | pos: gloss ; gloss / pos: gloss`.
level is an official list level (keep it) or `?` = you must judge it. Glosses are hints; the first may be obscure.

OUTPUT: one JSON object, keys = the word exactly as given:
{"ameliorate":{"l":"C2","uz":{"v":["yaxshilamoq","yengillashtirmoq"]},"easy":["improve"],"up":[{"pos":"verb","uz":"yaxshilamoq","up":["alleviate","mitigate"]}],"ex":"New laws were passed to ameliorate working conditions.","exuz":"Mehnat sharoitlarini yaxshilash uchun yangi qonunlar qabul qilindi."}}

Fields
- l: ONLY for words marked `?`: the CEFR level at which a learner would be expected to know the word's main meaning (A1–C2). Judge like English Vocabulary Profile / Cambridge: transparent, everyday words may be B1/B2 even if infrequent; reserve C2 for genuinely rare or literary words. Omit l when the input gives a level.
- uz: 1–4 Uzbek equivalents for each useful part of speech, commonest first. Codes: n v adj adv prep pron conj det intj num. Verbs end in -moq. Latin script, plain apostrophe ' (o', g', ma'no). Real, natural Uzbek; if no single word exists give a short phrase. No Russian unless it is the normal Uzbek loan. No Cyrillic.
- easy: 0–2 simpler everyday English words with the same meaning (omit if none).
- up: other words of equal or higher level that can replace it in essays, grouped by meaning, 2–4 words per group, max 2 groups, with a short Uzbek label. pos: noun verb adj adv. Omit when nothing truly fits (concrete nouns such as "cloak", "walnut"). Never list a simpler word here.
- ex + exuz: one natural sentence of 6–14 words showing the main meaning, and its accurate Uzbek translation. Always include for B2, C1 and C2.

Skip (omit) proper names, abbreviations, foreign words, misspellings, plain inflected forms, vulgar or sexual words, slurs and drug slang. Keep sentences suitable for a 14-year-old.

METHOD: write the entries yourself from your knowledge; do not generate them with a script or template. Write in several parts if needed (e.g. a JS file per ~100 words merged at the end), leave only the final JSON. Validate: JSON parses, no Cyrillic, every key occurs in the input, all l values valid. Edit no other files; do not start other agents.
Reply with only: words written, words skipped, and anything you were unsure of (one line).
