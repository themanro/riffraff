# Releases

`v` is the asset version in `index.html` (D-002). "Live" means pushed to GitHub Pages.

| v | Date | Status | Changes |
|---|---|---|---|
| 1–2 | 2026-06-25 | Live | First version; full-width neck; editable sequence numbers. |
| 3 | 2026-06-25 | Live | Effects picker with the full Headrush rig list. |
| 4–12 | 2026-12 | Live with v14 | Voice entry, theory, drag notes, tab-note selection, translator, wood theme, instrument manager, colors toggle. |
| 13 | 2026-12-06 | Live with v14 | Song structure view, print chart, copy as text, share links. |
| 14 | 2026-12-07 | **Live (current)**, commit `7f1e30a` | Wood redesign: light surfaces, tokens, segmented controls, IBM Plex fonts, single-line rows, mobile layout. KB started. |

## Before a push

1. Increase `v` in `index.html`.
2. Test on `http://localhost:8777/?fresh=N` in both themes, at 1280px and 375px.
3. Add a row to this table.
4. Push only when the owner says so (D-010).
