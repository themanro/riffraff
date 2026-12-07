# Design system

All styles are in `style.css`. The file has three layers:

1. **Mono base** (top of the file). Black and white, lines only. It is the print and export look.
2. **Wood theme** (`body[data-theme="rich"]`). Tokens first, then components.
3. **Print** (`@media print`). It resets wood tokens to plain paper.

## Wood tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#f7f6f3` | Page background |
| `--surface` | `#fff` | Cards, buttons, fields |
| `--surface-2` | `#f3f1ed` | Tab text blocks, table headers, chips |
| `--surface-3` | `#e9e6e0` | Segmented-control track, hover on ghost buttons |
| `--fg` | `#1f1b16` | Text; fill of "on" toggles |
| `--muted` | `#736c64` | Labels, secondary text |
| `--line` | `#e7e3dd` | Hairline borders and row dividers |
| `--line-strong` | `#d5d0c8` | Button and field borders |
| `--accent` | `#c0601e` | Primary action, focus ring, active part, brand mark |
| `--accent-soft` | `#fbeee2` | Active part halo, "colors: on" |
| `--radius` / `--radius-sm` | `12px` / `8px` | Cards / buttons and fields |
| `--shadow-xs/sm/lg` | — | Buttons / cards / modal |

Fonts: `--sans` = IBM Plex Sans, `--mono` = IBM Plex Mono.

## Components

| Component | Class / element | Rules |
|---|---|---|
| Button | `button` | Height 30px. Outline style. `.on` = dark fill. `.primary` = accent fill. Use one primary for each panel. |
| Ghost button | `.bar button` | Top bar only. No border until hover. |
| Segmented control | `.seg` | Use for a choice of 2–4 views or modes (tabs/structure, chord/notes). The active item is a raised white pill. |
| Select | `select` | Same size as a button. Custom chevron. |
| Inline-edit input | `input` | No border. Shows a fill on hover and an accent ring on focus. |
| Field | `.trackctl input`, `.smeta input.num`, `.part-head input.fx`, `.imform input` | Boxed input where the user types a value. |
| Card | `.panel`, `.part`, `.srows`, `table.ctab` | White, 1px `--line` border, `--radius`, `--shadow-sm`. |
| Section label | `h2.sect` | 12px, uppercase, muted. |
| Chip | `.chip` | Pill, 24px high. `×` removes it. |
| Arrangement | `.arr` (`.ahead`, `.acell`, `.alab`) | CSS grid. Column width = bars × repeats (`fr`). Row 1 = parts, then one lane per band member. The same part back to back merges into one lane block. Scrolls sideways when a bar is narrower than `--barw`. Pauses are hatched. Print uses `.arrprint`: lines of `PRINT_BARS` (8) bars, same scale on each line (`.afill` pads a short line), text wraps. Inside a block: a thin line at each bar and a heavy line where a repeat starts (`.bars` / `.reps`, `--n` / `--r`). Text has its own background so lines pass behind it. |
| Part color | `.hue` + `style="--h:N"` | `--h` comes from `SEC_HUES[def.hue]`. `.hue` sets `--tint`, `--ink`, `--edge`, `--solid`. Wood only; mono and print ignore it. |
| Part card | `.pcard` | Collapsed: swatch, name, use count, "+ add", layer summary. Open: name, swatches, one row per band member, note, tab links. |
| Fretboard | `.fbwrap table.fb` | Rosewood. The only dark surface. Note markers use `pcColor()`. |

## Visual rules

- Draw one line between two rows. An input inside a row must not add a second line.
- Do not add explainer text in the UI. Labels only.
- The app uses the full browser width. Do not set a max-width on `#app`.
- Never use a one-sided accent border (a thick colored left edge, `border-left` or `inset Npx 0 0` shadow). Use a fill or an even 1px edge on all sides.
- Put the brackets around part names (`[Riff A]`) in mono only. Wood hides them with `.br`.
- Use `pcText(pc)` for colored note text on light surfaces. Use `pcColor(pc)` for fills on the neck and the piano.
- Keep tab text monospaced.
- Check each change in both themes, at 1280px and at 375px. The page must not scroll sideways at 375px.
- Check print with the struct view: the chart must be black on white.

## Reference libraries

These libraries set the target look. We do not install them (see D-007).

- ObsidianUI — https://www.obsidianui.dev
- PanelUI — https://panelui.dev/docs/web
- beUI — https://beui.dev
- HorizonX — https://horizonx.so
- 21st.dev — https://21st.dev (library index: https://21st.dev/community/libraries)
