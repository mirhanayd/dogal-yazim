# English writing rules (dogal-yazim)

These rules remove common AI patterns. They do NOT predict ZeroGPT: a paragraph that followed all of them scored 100%. To reach 0%, use the humanizer workflow in `rules/akis.md` (`dogal-yazim akis`); use these rules for first drafts and for a last clean-up done one change at a time.
Rule ids in brackets match the checker output.

## 1. Author trace
In the 4 Nov test, adding a voice helped one text reach 0% (with the ZeroGPT loop). On 14 Nov a voiced paragraph still scored 100%, so treat this as style advice, not a detector fix.

- Never leave an information sentence bare. A trace is any of: I / we / our / you; a contraction (it's, don't); an opinion or stance word (I think, honestly, probably, though, still, just); a question; an analogy (same reason, like a, as if); a conversational opener (So, And, But, Still, Take…). [en.yazar-izi]
- No paragraph may contain 4 or more bare sentences in a row, and at least 1 in 4 sentences per paragraph must carry a trace. [en.yazar-izi]
- Never state a statistic bare. Put distance or a voice on it: "Then I read that only one person in eight…", "the UN now guesses…". [en.yazar-izi.istatistik]
- Explain a mechanism with an analogy, not textbook prose: "Trees sweat, basically. Same reason you shiver climbing out of a pool."
- Open sections with a question or a short fragment when it fits: "Mental health? Messier."
- Do not invent personal experiences. If there is no real observation, use an opinion, a question or an analogy instead.

## 2. Sentence rhythm
- Warning only: mean sentence length 10–22 words. Hard rule: no sentence over 30 words. [en.ritim.ortalama, en.ritim.uzun]
- Warning only: some short sentences help variety. A 0% paragraph on 14 Nov had none. [en.ritim.kisa-oran, en.ritim.kisa-paragraf]
- No three consecutive sentences within ±3 words of each other. [en.ritim.tekduze]
- No ", which…" clauses; make a new sentence. [en.ritim.which]
- Fewer than 1 comma per sentence on average. [en.ritim.virgul]
- No three-item lists ("A, B, and C" / "A, B or C"); two items at most. [en.ritim.uclu-liste]

## 3. Banned words and phrases (zero tolerance) [en.kelime.yasakli]
significant(ly), crucial, essential, vital, pivotal, notable/notably, noteworthy, compelling, undeniable,
delve, foster, enhance, leverage, underscore, highlight, navigate, ensure, facilitate,
landscape, realm, tapestry, mechanisms, resilience, inclusivity/inclusive, framework,
furthermore, moreover, additionally, in addition, ultimately, overall,
"it is important to note", "plays a crucial/important/key role", "a growing body of", "in today's world",
"not only … but also", "serves as", "this essay examines/explores/discusses/will", "is defined as", "refers to", "is a broad concept".
Replace with the concrete thing, the number, or nothing.

## 4. Paragraphs and transitions
- At most one sentence per paragraph opens with a transition (However, Therefore, Thus, For example, In particular, Finally…). [en.paragraf.gecis]
- No two consecutive sentences start with the same word; at most one "This…" opener per paragraph. [en.paragraf.ayni-baslangic, en.paragraf.this]
- "can help" / "can be used": at most twice in the whole text. [en.paragraf.kalip-fiil]
- Paragraph length varies between 2 and 6 sentences; neighbours differ. [en.paragraf.uzunluk]
- Do not end a paragraph with a summary ("This highlights…", "Therefore…", "Overall…"). [en.paragraf.ozet-bitis]
- No roadmap intro; open with the claim.

## 5. Content and voice
- Every paragraph has a concrete item: number, year, place, person or study name. [en.ses.somut]
- Each section includes one opinion, objection or limitation.
- At most two hedges (may, might, could, can) per paragraph. [en.ses.cekince]
- One spelling standard, American or British. [en.yazim.tutarlilik]
- If the genre is academic, carry the trace with "we", opinions and questions rather than slang.

## Never
- Deliberate punctuation errors, run-on sentences, or fragments with no verb just to lower the score.
- Changing what a claim says: an association is not a cause, a hedge stays a hedge, numbers stay exact.
