# Task: "stronger word" suggestions for an English learner dictionary
Reader: an Uzbek teenager preparing for an English olympiad. They look up a simple word and want higher-level words to use INSTEAD of it in essays and speech. This is the app's most important feature, so accuracy matters more than quantity.

INPUT, one word per line: `word | level | pos(s): Uzbek translation`.

OUTPUT: a JSON object, word → array of meanings:
{"feel":[{"pos":"verb","uz":"his qilmoq","up":["sense","perceive","undergo"],"ex":"She perceived a slight change in his voice."}]}
- pos: noun, verb, adj, adv, prep, conj, pron, det (exactly these spellings), one that the input line lists for the word.
- uz: 1–3 word Uzbek meaning of THIS sense (Latin script, plain apostrophe ', no Cyrillic; verbs in -moq). Use the input translation's wording when it fits.
- up: 2–4 real English words or short set phrases that can replace the word in that sense, each clearly HIGHER in CEFR level than the word itself, ordered from lower to higher (B1 → C2). Never same-level or easier words. Same part of speech and grammar. No archaic, slang, vulgar or very technical words. No hyponyms/hypernyms that change the meaning (dog → canine only if really used so).
- ex: one natural sentence (6–14 words) that uses one of the "up" words (an inflected form is fine), suitable for a teenager. Every sentence must be written by you for that word.
- 1 meaning for most words, 2–3 for words with several common meanings.
Many words have no honest stronger alternative (names of objects, animals, foods, colours, numbers, days, grammar words: table, cat, seven, Monday, the). OMIT these; do not force it. Omit only when there really is nothing useful: for concrete nouns consider formal synonyms (house → residence, dwelling; job → occupation; food → cuisine, nourishment).

METHOD: read every line and judge it yourself; do not generate content with a script or template. Write in several parts if needed, then merge. Validate: JSON parses, no Cyrillic, all keys are in the input, no word suggests itself, every "ex" contains one of its "up" words (allow inflection). Delete temporary files. Edit no other files; start no other agents.
Reply with only: number of words done, number omitted, and anything unsure (one line).
