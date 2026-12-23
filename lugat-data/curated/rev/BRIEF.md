# Task: correct the Uzbek translations of common English words (A1–C2) in a learner dictionary
Reader: an Uzbek teenager. This text is the first thing shown for each word, so it must be right.

INPUT, one word per line: `word | pos: [current Uzbek translations] (first English gloss) / pos: [...] (...)`.
The current translations come from open data and are often wrong (e.g. feel → "qilmoq"), missing (`[]`), archaic, in odd order, or belong to another part of speech. The gloss is only a hint and may be an obscure sense.

OUTPUT: a JSON object containing ONLY what must change:
{"feel":{"v":["his qilmoq","sezmoq"],"n":["his","tuyg'u"]}}
For each word and pos you list, give the full corrected list, which REPLACES the current one:
- 1–4 natural modern Uzbek equivalents, the most common meaning of that word+pos first, then other important everyday meanings.
- Verbs end in -moq (or -maslik). Latin script, plain apostrophe '. No Cyrillic. No Russian unless it is the normal Uzbek loan.
- Function words: a short equivalent or a note in parentheses starting with "(".
Fill `[]` for every part of speech a learner really meets (book v → "oldindan buyurtma qilmoq"). Leave out a pos that is obscure (e.g. "you" as a noun, letter names), but if an obscure pos has a wrong or misleading current translation, set it to [] to clear it.
If a pos is already correct, complete and well ordered, omit it. Nothing vulgar or sexual.

METHOD: read every line and judge it yourself; do not generate with a script or template. Validate that the JSON parses, has no Cyrillic, and every key occurs in the input. Delete temporary files. Edit no other files; do not start other agents.
Reply with only: words changed, and anything you were unsure of (one line).
