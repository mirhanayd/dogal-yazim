# AGENTS.md — dogal-yazim

Use these instructions whenever you write or revise English or Turkish prose in this project (essays, reports, assignments, posts).

## Loop
1. Read the rules once: `npx -y github:mirhanayd/dogal-yazim kurallar --dil <en|tr>` (or the MCP tool `dogal_yazim_kurallar`).
2. Write the draft to a file.
3. Check it: `npx -y github:mirhanayd/dogal-yazim kontrol <file> --dil <en|tr>` (or MCP `dogal_yazim_kontrol`). Exit code 0 = passed, 1 = failed.
4. Fix every `[HATA]` line, then `[UYARI]` lines where meaning allows. Rewrite only the sentences the report names.
5. Repeat 3–4 until the report says `SONUÇ: GEÇTİ`.
6. Diff against the source: numbers, names, hedges and causal strength must be unchanged.

## The rules that matter most
- **Author trace.** Never leave an information sentence bare. Give it a voice: I/we (biz), an opinion (I think / bence), a question, an analogy, or distance to the source ("the UN now guesses…", "BM'ye bakılırsa… yaşıyormuş"). Statistics must never be stated bare.
- **Rhythm.** EN mean sentence 10–16 words (max 30); TR 8–14 (max 22). At least 15% of sentences ≤6 words. No three-item lists.
- **Banned phrases.** EN: furthermore, moreover, crucial, significant, delve, foster, enhance, "plays a … role", ", which"… TR: Bu bağlamda, Bununla birlikte, Dolayısıyla, "önemli bir rol oynamaktadır", "tarafından", -ebilmektedir; -mektedir endings ≤10% of sentences.
- Full list: `kurallar` command.

## Never
- Invent experiences, sources or data to add voice.
- Insert deliberate errors or verbless fragments to lower a score.
- Strengthen or weaken a claim while rewriting.
