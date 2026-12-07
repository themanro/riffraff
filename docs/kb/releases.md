# Releases

`v` is the asset version in `index.html` (D-002). "Live" means pushed to GitHub Pages.

| v | Date | Status | Changes |
|---|---|---|---|
| 1–2 | 2026-06-25 | Live | First version; full-width neck; editable sequence numbers. |
| 3 | 2026-06-25 | Live | Effects picker with the full Headrush rig list. |
| 4–12 | 2026-12 | Live with v14 | Voice entry, theory, drag notes, tab-note selection, translator, wood theme, instrument manager, colors toggle. |
| 13 | 2026-12-06 | Live with v14 | Song structure view, print chart, copy as text, share links. |
| 14 | 2026-12-07 | Live, commit `7f1e30a` | Wood redesign: light surfaces, tokens, segmented controls, IBM Plex fonts, single-line rows, mobile layout. KB started. |
| 15 | 2026-12-07 | Live with v21 | Edit recorded notes in place: fret, string (same pitch), delete, step through notes; keyboard + selection-bar buttons. |
| 16 | 2026-12-07 | Live with v21 | Song parts are masters (name, color, layers, tab links); sections are uses of a part. Band members. Layered arrangement graphic. Print and shared view: arrangement + band matrix. Old songs migrate on load. |
| 17 | 2026-12-07 | Live with v21 | Full browser width: no max-width on `#app` (both themes, shared view). Side padding stays. |
| 18 | 2026-12-07 | Live with v21 | Chart prints A4 landscape. Print all, or one copy for each band member (own lane, own column, "tacet" rows, own tabs). |
| 19 | 2026-12-07 | Live with v21 | Print arrangement in 8-bar lines on one scale, text wraps (no "i…" cut-offs), black lines on white. Screen keeps one scrolling line. |
| 20 | 2026-12-07 | Live with v21 | Removed one-sided accent borders: arrangement lane cells, tab block (mono), theory line. |
| 21 | 2026-12-07 | Live with v21 | Bar lines inside arrangement blocks (thin = bar, heavy = repeat), screen and print. |

## Before a push

1. Increase `v` in `index.html`.
2. Test on `http://localhost:8777/?fresh=N` in both themes, at 1280px and 375px.
3. Add a row to this table.
4. Push only when the owner says so (D-010).
