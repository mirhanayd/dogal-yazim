# AGENTS.md — dogal-yazim

Use these instructions whenever you write or revise English or Turkish prose in this project (essays, reports, assignments, posts).

## Loop
1. Read the rules once: `npx -y github:mirhanayd/dogal-yazim kurallar --dil <en|tr>` (or the MCP tool `dogal_yazim_kurallar`).
2. Write the draft to a file.
3. Check it: `npx -y github:mirhanayd/dogal-yazim kontrol <file> --dil <en|tr>` (or MCP `dogal_yazim_kontrol`). Exit code 0 = passed, 1 = failed.
4. Fix every `[HATA]` line, then `[UYARI]` lines where meaning allows. Rewrite only the sentences the report names.
5. Repeat 3–4 until the report says `SONUÇ: GEÇTİ`. This only means the style rules pass.
6. Run the text through ZeroGPT (with a browser tool if you have one; otherwise ask the user to paste the score and the highlighted sentences). Rewrite ONLY the highlighted sentences, change their wording and structure substantially, and re-check. Repeat until 0% or until the user stops.
7. Diff against the source: numbers, names, hedges and causal strength must be unchanged.

Warning (tested 14 Nov 2026): the checker does not predict ZeroGPT. A paragraph that passed every rule scored 100%; no single writing tactic worked on two different texts. Step 6 is the only part that reliably reached 0%.

## Style rules (hygiene, not a detector guarantee)
- **Author trace.** Never leave an information sentence bare. Give it a voice: I/we (biz), an opinion (I think / bence), a question, an analogy, or distance to the source ("the UN now guesses…", "BM'ye bakılırsa… yaşıyormuş"). Statistics must never be stated bare.
- **Rhythm (warning only).** Vary sentence length; EN max 30 words, TR max 22. No three-item lists.
- **Banned phrases.** EN: furthermore, moreover, crucial, significant, delve, foster, enhance, "plays a … role", ", which"… TR: Bu bağlamda, Bununla birlikte, Dolayısıyla, "önemli bir rol oynamaktadır", "tarafından", -ebilmektedir; -mektedir endings ≤10% of sentences.
- Full list: `kurallar` command.

## Never
- Invent experiences, sources or data to add voice.
- Insert deliberate errors or verbless fragments to lower a score.
- Strengthen or weaken a claim while rewriting.
