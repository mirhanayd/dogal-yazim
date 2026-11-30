# AGENTS.md — dogal-yazim

Use this whenever the user wants English or Turkish prose (essay, report, assignment) to read as human-written on ZeroGPT. Full workflow with numbers: `npx -y github:mirhanayd/dogal-yazim akis` (MCP: `dogal_yazim_akis`).

## The one rule
The text that passes ZeroGPT comes from a humanizer, not from you. On the same section: raw humanizer output 6.5% AI, with 16% of words fixed 15.8%, with sentences rewritten by Claude 74.7%. Writing to style rules scored 100%; imitating the user's own style scored 100%. So never rewrite humanizer sentences: fix only the words that are wrong.

## Loop
1. Save the source as `orijinal.txt` (paragraphs separated by blank lines).
2. `dogal-yazim parcala orijinal.txt --kelime 200` → chunks for the humanizer (aihumanize.io: 200 words per free request). The user handles sign-in, quotas and CAPTCHAs; you never do.
3. Save the humanizer output verbatim as `ham.txt`; copy it to `duzeltilmis.txt`.
4. `dogal-yazim anlam orijinal.txt ham.txt` → lost/invented numbers, lost terms, citations and paths, dropped sentences and paragraphs, hedge, quantifier, negation and question changes. Also read each paragraph against the source: reversed claims, association turned into cause, wrong subject, wrong technical word.
5. In `duzeltilmis.txt` change only the wrong words. For dropped or garbled sentences, send the original sentences to the humanizer again and fix its output the same way. Keep harmless oddities (odd word choices, long sentences, ", which", spelled-out numbers).
6. `dogal-yazim fark ham.txt duzeltilmis.txt` (aim ≤15–20%) and `dogal-yazim anlam orijinal.txt duzeltilmis.txt` (0 errors).
7. `dogal-yazim parcala duzeltilmis.txt --karakter 15000` → test every window on zerogpt.com **at least 3 times**; ZeroGPT is not deterministic. Accept a window only at 0% on every run. Use `tools/zerogpt-tarayici.js` if you have a browser tool.
8. A flagged block: (a) revert your own edits in it that meaning does not need; (b) re-humanize the sentences that were flagged in the raw text too; (c) only if no humanizer is available, write 2–3 alternatives for those 2–4 sentences in plain, slightly clumsy student English (passive, prepositional chains, ordinary words, fully grammatical) and test them in a batch. Never rewrite whole paragraphs.
9. Review fixes and style clean-up (Firstly, Moreover, dashes…) last, one change at a time, each re-tested. Keep only what stays at 0%.
10. Before delivery: `anlam` against the original, and `dogal-yazim ozet` equal to `__ozet()` in the ZeroGPT tab, so the tested text is the delivered text. Tell the user how many runs each window passed and that headings, other window boundaries and the AI-use paragraph can change the score.

## Never
- Invent experiences, sources, data or numbers; delete those the humanizer invents.
- Add deliberate errors or fragments to lower a score.
- Change a claim's strength (hedges, quantifiers, causality) while fixing.
- Humanize or hide the user's AI-use statement; remind them once to follow the course policy and to mention the humanizer there.
- Bypass sign-in walls, CAPTCHAs or bot checks on humanizer or detector sites.
