---
name: dogal-yazim
description: Write or revise English/Turkish text so it reads human-written and scores low on AI detectors (ZeroGPT), using tested rules and the dogal-yazim checker. Use for "doğal yaz", "insan gibi", detector-safe drafts.
---

# dogal-yazim

Rules measured on ZeroGPT (Nov 2026): AI-style text scored 99.7% (EN) / 80% (TR); text following these rules scored 0% in both languages. The rule that mattered most is **author trace**: plain, impersonal information sentences get flagged even when rhythm is perfect.

## Workflow

1. Detect the language (English or Turkish). Apply only that language's section below.
2. Draft with the rules. Start from author trace, then rhythm, then banned phrases.
3. Check the draft with the tool, in this order of preference:
   - MCP tool `dogal_yazim_kontrol` with `{ "metin": <text>, "dil": "en" | "tr" }`, if it is available.
   - Shell: save the text to a file and run `npx -y github:mirhanayd/dogal-yazim kontrol <file> --dil <en|tr>` (exit code 0 = GEÇTİ, 1 = GEÇMEDİ).
   - If neither works, check the rules by hand with the checklist at the end.
4. Fix every `[HATA]`. Fix `[UYARI]` items when it does not hurt meaning. Re-run until the report says `GEÇTİ`. Rewrite only the sentences the report names; do not rewrite passing paragraphs.
5. Compare the final text with the source or the earlier draft: every number, name and hedge is unchanged, and no association became a cause.
6. Tell the user the result in one or two lines: checker passed, remaining warnings, and that the final ZeroGPT check is theirs (detectors differ and change).

Never invent personal experiences, sources or data to add "voice". If no real observation exists, use an opinion, a question or an analogy. If the text is for a course, remind the user once to follow the course's AI-use policy.

## English rules

**Author trace (most important)**
- Never leave an information sentence bare. Trace = I / we / our / you, a contraction, a stance word (I think, honestly, probably, though, still, just), a question, a colon, dash or parentheses, an analogy (same reason, like a), or a conversational opener (So, And, But, Still, Take…).
- No paragraph has 4+ bare sentences in a row; at least 1 in 4 sentences per paragraph carries a trace.
- Never state a statistic bare: "Then I read that only one person in eight…", "the UN now guesses…".
- Explain mechanisms with an analogy, not textbook prose. Open some sections with a question or a short fragment ("Mental health? Messier.").
- Academic genre: carry the trace with "we", opinions, limitations and questions rather than slang.

**Rhythm**
- Mean sentence 10–16 words, none over 30. At least 15% of sentences ≤6 words.
- No three consecutive sentences within ±3 words. No ", which". Under 1 comma per sentence. No three-item lists.

**Banned (zero tolerance)**
significant(ly), crucial, essential, vital, pivotal, notable/notably, noteworthy, compelling, undeniable, delve, foster, enhance, leverage, underscore, highlight, navigate, ensure, facilitate, landscape, realm, tapestry, mechanisms, resilience, inclusivity, framework, furthermore, moreover, additionally, in addition, ultimately, overall, "it is important to note", "plays a … role", "a growing body of", "in today's world", "not only … but also", "serves as", "this essay examines/explores", "is defined as", "refers to".

**Paragraphs**
- ≤1 transition opener per paragraph (However, Therefore, For example…). No two consecutive sentences starting with the same word; ≤1 "This…" opener per paragraph.
- "can help" / "can be used" at most twice in the text. Paragraphs vary between 2 and 6 sentences. No summary closers ("This highlights…").
- Every paragraph has a concrete number, name, place or study. One opinion or limitation per section. ≤2 hedges (may/might/could/can) per paragraph. One spelling standard.

## Turkish rules (Türkçe)

**Yazar izi (en önemli)**
- İstatistiği asla çıplak verme: "Bir rakam beni epey şaşırttı: 1900'de her sekiz kişiden yalnızca biri kentte yaşıyormuş. BM'ye bakılırsa…"
- Paragrafta art arda 4+ çıplak bilgi cümlesi olmasın. İz: ben/biz, -ımız/-imiz, birinci şahıs fiil (-yoruz, -dık, -malıyız), cümle sonunda -mış, bence, bana göre, sanırım, aslında, açıkçası, belki, zaten, yine de, yani, bu yüzden, bakılırsa, soru, iki nokta, tire, parantez, sanki/tıpkı.
- Görüş ve "biz" kullan ("Bana göre…", "dikkatli olmalıyız", "kentlerimiz").

**Ekler**
- -mektedir/-maktadır ile biten cümle toplamın ≤%10'u, paragrafta ≤1. -ebilmektedir yasak → -ebilir.
- Aynı ekle biten 3 ardışık cümle yok (geçmiş zaman anlatımı hariç); -dır ya da -mektedir ile biten 2 ardışık cümle yok. Sonları karıştır: geniş zaman, -iyor, geçmiş, isim cümlesi, -malı.

**Ritim**
- Ortalama cümle 8–14 kelime, hiçbiri 22'yi geçmesin. Cümlelerin ≥%15'i ≤6 kelime.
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
- [ ] Mean sentence length in range; no over-long sentence; ≥15% short sentences.
- [ ] No banned word or pattern (search for each).
- [ ] EN: no ", which", no three-item list, ≤1 transition per paragraph. TR: -mektedir ≤10%, no -ebilmektedir, no "tarafından", no 3 identical endings.
- [ ] Meaning, numbers and hedges match the source.
