---
name: dogal-yazim
description: Write or revise English/Turkish text so it reads human-written, using the dogal-yazim style checker and a ZeroGPT test-and-rewrite loop. Use for "doğal yaz", "insan gibi", AI-detector-safe drafts.
---

# dogal-yazim

Style rules for English and Turkish prose, plus a detector loop. **Read this first:** in tests on 14 Nov 2026 a paragraph that followed every rule scored 100% on ZeroGPT, and across 17 variants no single writing tactic worked on two different texts. ZeroGPT judges the whole text as a black box. The rules below remove obvious AI patterns; only the ZeroGPT loop (step 5) reliably reached 0%. Never promise the user a score.

## Workflow

1. Detect the language (English or Turkish). Apply only that language's section below.
2. Draft with the rules. Start from author trace, then rhythm, then banned phrases.
3. Check the draft with the tool, in this order of preference:
   - MCP tool `dogal_yazim_kontrol` with `{ "metin": <text>, "dil": "en" | "tr" }`, if it is available.
   - Shell: save the text to a file and run `npx -y github:mirhanayd/dogal-yazim kontrol <file> --dil <en|tr>` (exit code 0 = GEÇTİ, 1 = GEÇMEDİ).
   - If neither works, check the rules by hand with the checklist at the end.
4. Fix every `[HATA]`. Fix `[UYARI]` items when it does not hurt meaning. Re-run until the report says `GEÇTİ`. This only means the style rules pass.
5. ZeroGPT loop. If you have a browser tool, paste the text into zerogpt.com yourself and read the score and the highlighted sentences; otherwise ask the user to paste them. Rewrite ONLY the highlighted sentences: change wording and sentence structure substantially (not one synonym), keep meaning. Re-test. Repeat until 0% or the user stops. Expect several rounds; text you write tends to be flagged again, so vary the approach each round (longer explanatory sentences, plainer student register, first-person reasoning, merging or splitting sentences).
6. Compare the final text with the source or the earlier draft: every number, name and hedge is unchanged, and no association became a cause. Humanizer tools often break this; check their output the same way.
7. Tell the user the result in one or two lines: the last ZeroGPT score you saw (or that they still need to test it), and any meaning you had to change.

Never invent personal experiences, sources or data to add "voice". If no real observation exists, use an opinion, a question or an analogy. If the text is for a course, remind the user once to follow the course's AI-use policy.

## English rules

**Author trace**
- Never leave an information sentence bare. Trace = I / we / our / you, a contraction, a stance word (I think, honestly, probably, though, still, just), a question, an analogy (same reason, like a), or a conversational opener (So, And, But, Still, Take…).
- No paragraph has 4+ bare sentences in a row; at least 1 in 4 sentences per paragraph carries a trace.
- Never state a statistic bare: "Then I read that only one person in eight…", "the UN now guesses…".
- Explain mechanisms with an analogy, not textbook prose. Open some sections with a question or a short fragment ("Mental health? Messier.").
- Academic genre: carry the trace with "we", opinions, limitations and questions rather than slang.

**Rhythm (warning only; did not predict ZeroGPT)**
- Vary sentence length; none over 30 words.
- No three consecutive sentences within ±3 words. No ", which". Under 1 comma per sentence. No three-item lists.

**Banned (zero tolerance)**
significant(ly), crucial, essential, vital, pivotal, notable/notably, noteworthy, compelling, undeniable, delve, foster, enhance, leverage, underscore, highlight, navigate, ensure, facilitate, landscape, realm, tapestry, mechanisms, resilience, inclusivity, framework, furthermore, moreover, additionally, in addition, ultimately, overall, "it is important to note", "plays a … role", "a growing body of", "in today's world", "not only … but also", "serves as", "this essay examines/explores", "is defined as", "refers to".

**Paragraphs**
- ≤1 transition opener per paragraph (However, Therefore, For example…). No two consecutive sentences starting with the same word; ≤1 "This…" opener per paragraph.
- "can help" / "can be used" at most twice in the text. Paragraphs vary between 2 and 6 sentences. No summary closers ("This highlights…").
- Every paragraph has a concrete number, name, place or study. One opinion or limitation per section. ≤2 hedges (may/might/could/can) per paragraph. One spelling standard.

## Turkish rules (Türkçe)

**Yazar izi**
- İstatistiği asla çıplak verme: "Bir rakam beni epey şaşırttı: 1900'de her sekiz kişiden yalnızca biri kentte yaşıyormuş. BM'ye bakılırsa…"
- Paragrafta art arda 4+ çıplak bilgi cümlesi olmasın. İz: ben/biz, -ımız/-imiz, birinci şahıs fiil (-yoruz, -dık, -malıyız), cümle sonunda -mış, bence, bana göre, sanırım, aslında, açıkçası, belki, zaten, yine de, yani, bu yüzden, bakılırsa, soru, sanki/tıpkı.
- Görüş ve "biz" kullan ("Bana göre…", "dikkatli olmalıyız", "kentlerimiz").

**Ekler**
- -mektedir/-maktadır ile biten cümle toplamın ≤%10'u, paragrafta ≤1. -ebilmektedir yasak → -ebilir.
- Aynı ekle biten 3 ardışık cümle yok (geçmiş zaman anlatımı hariç); -dır ya da -mektedir ile biten 2 ardışık cümle yok. Sonları karıştır: geniş zaman, -iyor, geçmiş, isim cümlesi, -malı.

**Ritim (yalnızca uyarı; ZeroGPT'yi tahmin etmedi)**
- Cümle uzunluklarını çeşitlendir; hiçbiri 22 kelimeyi geçmesin.
- Paragrafta ≤1 noktalı virgül. Üçlü liste ("A, B ve C") yok. Cümlede ≤1 sıfat-fiil yan cümlesi.

**Yasaklı kalıplar**
Bu bağlamda, Bununla birlikte, Bunun yanı sıra, Dolayısıyla, Sonuç olarak, Buna karşılık, Öte yandan, cümle başında Ayrıca; … rol oynamaktadır, önem taşır/taşımaktadır, önem arz etmektedir, kritik bir hâl; ortaya koymaktadır, ele alınacaktır, değerlendirilecektir, göz önünde bulundurulduğunda, söz konusu; Günümüzde, Son yıllarda giderek…, insanlık tarihinin…; yalnızca … değil, aynı zamanda; … ifade eden geniş bir kavram; … kapsamaktadır. "tarafından" yasak ("Kaplan'ın geliştirdiği"). Edilgen (-ılmakta, -ilmiştir) paragrafta ≤1.

**İçerik ve TDK**
- Her paragrafta somut öğe; metinde en az bir yerel örnek (Türkiye, KKTC).
- Tırnak ve kesme işareti tek tip; özel ada gelen ek kesmeyle (Ulrich'in); de/da ve ki bağlacı ayrı; dâhil, mekân, hâl; yüzde tek biçimde (%70 ya da yüzde 70). Akademik terimleri gündelik karşılığına indirme.

## Never (both languages)
- Deliberate punctuation errors, run-ons or verbless fragments just to lower a score.
- Changing a claim's strength: risk factor ≠ cause, "ilişkilendirilmektedir" ≠ "artırır"; hedges and numbers stay exact.

## Manual checklist (when the tool is unavailable)
- [ ] Every statistic has a voice; no 4 bare sentences in a row.
- [ ] No over-long sentence; lengths vary.
- [ ] No banned word or pattern (search for each).
- [ ] EN: no ", which", no three-item list, ≤1 transition per paragraph. TR: -mektedir ≤10%, no -ebilmektedir, no "tarafından", no 3 identical endings.
- [ ] Meaning, numbers and hedges match the source.
- [ ] ZeroGPT loop done, or the user knows it still needs to be done.
