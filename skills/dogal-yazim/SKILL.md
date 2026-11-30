---
name: dogal-yazim
description: Make English/Turkish text pass ZeroGPT at 0% without changing its meaning: humanizer output, minimal word-level fixes checked by the dogal-yazim tool, repeated ZeroGPT tests. Use for "doğal yaz", "insan gibi", "AI çıkmasın", "%0 AI", humanizer clean-up.
---

# dogal-yazim

This workflow took a 38,000-character research report to 0% on ZeroGPT in all four sections, each tested 3–5 times (Nov 2026). The full write-up is in `npx -y github:mirhanayd/dogal-yazim akis`; the numbers are in the repo's `docs/deneyler.md`.

**The one rule.** The text that passes comes from a humanizer, not from you. On the same section, the raw aihumanize output scored 6.5% AI. With only the wrong words fixed (16% of words changed) it scored 15.8%. With broken sentences rewritten by Claude (36% changed) it scored 74.7%. A paragraph written to style rules scored 100%, and so did one imitating the user's own style. So never rewrite humanizer sentences: change only the words that are wrong. Never promise a score.

## Tool access
Prefer the MCP tools when they are available: `dogal_yazim_akis`, `dogal_yazim_parcala`, `dogal_yazim_anlam`, `dogal_yazim_fark`, `dogal_yazim_kontrol`. Otherwise use the shell: `npx -y github:mirhanayd/dogal-yazim <akis|parcala|anlam|fark|ozet|kontrol> …`. If neither works, follow the steps by hand.

## Workflow
1. **Source.** Save the user's text as `orijinal.txt`, with paragraphs separated by blank lines. This is the only meaning reference. If the text is for a course, remind the user once to follow the course's AI-use policy and to mention the humanizer in their AI statement.
2. **Chunk.** Run `parcala orijinal.txt --kelime 200`. Each chunk ends at a paragraph boundary.
3. **Humanize.**
   - The user (or you, if you have a browser) runs each chunk through a humanizer. aihumanize.io worked best; its free tier takes 200 words per request.
   - The user handles sign-in, quotas and CAPTCHAs. Never bypass them yourself.
   - Save the output verbatim as `ham.txt` and never edit it. Copy it to `duzeltilmis.txt`.
4. **Meaning check.** Run `anlam orijinal.txt ham.txt`. It reports:
   - lost or invented numbers (it also reads spelled-out numbers),
   - lost terms, citations, file paths and hashes,
   - dropped sentences and paragraphs,
   - changes to hedges, quantifiers, negation and questions.

   Then read every paragraph next to the source and look for what the tool can't see: reversed claims, association turned into cause, a wrong subject, a wrong technical word ("logging probabilities", "two KV caches for each branch"), and names or figures the humanizer invented.
5. **Minimal fix.** In `duzeltilmis.txt`:
   - Change only the wrong words.
   - For dropped or garbled sentences, give the original sentences to the humanizer again (several per request, separated by blank lines). Fix its output the same way.
   - Do not write those sentences yourself.
   - Leave harmless oddities alone: unusual word choices, long winding sentences, ", which", spelled-out numbers.
6. **Measure.**
   - Run `fark ham.txt duzeltilmis.txt` and aim for 15–20% or less. Its top paragraphs are the ones ZeroGPT will flag first.
   - Run `anlam orijinal.txt duzeltilmis.txt` and aim for 0 errors.
7. **ZeroGPT.**
   - Run `parcala duzeltilmis.txt --karakter 15000` (the free limit). Headings are dropped by default.
   - Test each window **at least 3 times**. ZeroGPT is not deterministic: the same text gave 0%, 3.3%, 0% and 4.8%.
   - Accept a window only at 0% on every run. A few yellow sentences at 0% are below the threshold.
   - With a browser tool, run the repo's `tools/zerogpt-tarayici.js` in the zerogpt.com tab. It provides `__kaydet`, `__varyant`, `__kuyruk` and `__ozet`. Store each section once, then send only `[old, new]` pairs. Start the queue, then poll every 30–40 seconds so you stay under the JavaScript tool's timeout.
8. **A flagged block.** ZeroGPT flags contiguous blocks, and an edit several paragraphs away can flip one. Try these in order:
   1. Revert your own edits inside the block that meaning does not need. Raw humanizer wording passes more often.
   2. Re-humanize the sentences that were also flagged in the raw text, then minimal-fix them.
   3. Only if no humanizer is available, write 2–3 alternatives for just those 2–4 sentences. Use plain, slightly clumsy student English: passive voice, prepositional chains ("in the case of", "as for", "with it"), ordinary words. Keep it fully grammatical. Test the alternatives as a batch and keep the one that passes on every run.

      Example that took a section from 15% to 0%: "With it the model is run two times for each token, one time on the real image and one time on a copy of it with noise put on top."
   4. Never rewrite whole paragraphs. Making nine sentences "more natural" pushed one section from 16.9% to 20.5%, and another attempt to 44.1%.
9. **Reviewer fixes, then style.**
   - Apply each requested correction. If it gets flagged, find wording with the same meaning. "The first four T = 999 runs used…" scored 12.4%; "Among the T = 999 runs, the first four used…" scored 0% four times out of four.
   - Do the style clean-up (`kontrol`: Firstly, Moreover, noteworthy, dashes) last, one change at a time, re-testing after each. In one section every single swap passed alone, but any two together scored 3–8%. Keep only the changes that pass, and tell the user which ones you left.
10. **Deliver.**
    - Run `anlam` against the original one more time.
    - Run `ozet <file>`. It must equal `__ozet()` for the tested text in the ZeroGPT tab, so the text you tested is the text you deliver.
    - In a .docx, replace paragraph text only; leave tables, headings, formulas and references alone.
    - Tell the user, per window, how many runs gave 0%.
    - Warn them about these traps:
      - Headings or a title block at the start of a pasted window raised one section from 0% to 17–21%.
      - A window that starts mid-section can score differently. Stretches that passed section by section gave 35% in one such window.
      - The AI-use statement is flagged and drags its neighbours with it (31–34%). The user writes that paragraph; never humanize or hide it.

## Writing from scratch (no humanizer)
The style rules (`kurallar --dil en|tr`, checked by `kontrol`) remove obvious AI patterns but do **not** predict ZeroGPT. A paragraph that passed every rule scored 100%. Use them as hygiene for a first draft, then still go through steps 2–10.

- EN banned words: significant, crucial, essential, vital, pivotal, noteworthy, delve, foster, enhance, leverage, underscore, highlight, navigate, ensure, facilitate, landscape, realm, tapestry, framework, furthermore, moreover, additionally, ultimately, overall, "it is important to note", "plays a … role", "not only … but also", "serves as".
- TR yasaklı kalıplar: Bu bağlamda, Bununla birlikte, Dolayısıyla, Sonuç olarak, Öte yandan, "önemli bir rol oynamaktadır", "önem arz etmektedir", "söz konusu", "tarafından", -ebilmektedir. -mektedir ile biten cümle %10'u geçmesin.

## Never
- Invent experiences, sources, data, numbers or people. Delete the ones the humanizer invents (it produced "Curtis confirmed" and "about 90% of the effort").
- Add deliberate errors, run-ons or fragments to lower a score.
- Change a claim's strength: hedges, quantifiers and numbers stay exact, and an association never becomes a cause.
- Bypass sign-in walls, CAPTCHAs or bot checks.
