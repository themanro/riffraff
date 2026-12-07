# Features and data model

## Data model

```
DB (localStorage "riffraff.v1")
├─ songs[]
│  ├─ name, artist, bpm, sig, chartTabs
│  ├─ structure[]  { id, kind:"sec"|"pause", name, bars, rep, note, links:[{t,p}] }
│  └─ tracks[]     { id, name, instrument, tuning[] }
│     └─ parts[]   { id, name, effects }
│        └─ blocks[] { id, notes[{string,fret,tech}], mode:"chord"|"seq", controls{} }
├─ activeSongId, view ("tabs"|"struct")
├─ theme ("mono"|"rich"), colors (bool)
└─ instruments[]   custom instruments { id, label, default[], presets{}, controls[] }
```

`bars` can be a fraction. The UI writes beats as `2b`.

## Tabs view

- Built-in instruments: 6/7/8-string guitar, 4/5-string bass. Custom instruments from the instrument manager.
- Click the neck to add notes. Play a block as a chord or as individual notes.
- Techniques for each note: palm mute, bend, harmonic.
- Drag a note on the neck to move it. Click, shift-click or drag tab notes to select them, then apply a technique.
- Effects for each part. The picker lists the owner's real rig.
- Voice entry (Web Speech API).
- Theory: chord names and song key estimate.
- Translator: copies parts to another instrument or tuning as a new track. The original track does not change.

## Song structure view

- Sections and pauses with bars (or beats), repeats and notes.
- Bar numbers, total bars and duration (needs bpm).
- Roadmap strip. Same section name = same color (wood, colors on).
- Links from sections to recorded parts. "Unplaced tabs" lists parts with no section. "Build from recorded parts" makes one section for each part.
- Part heads in tabs view show where each part is used.

## Output

- Print: tabs, or the structure chart with linked tabs.
- `.txt` export: ASCII tab plus the structure.
- `.json` export and import.
- "Copy as text": structure for chat apps.
- Share link: read-only view, "save to my songs" (D-005).

## Not built yet

- Edit the fret or string of a recorded note in place.
- Dark variant of the wood theme.
