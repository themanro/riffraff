# Features and data model

## Data model

```
DB (localStorage "riffraff.v1")
├─ songs[]
│  ├─ name, artist, bpm, sig, chartTabs
│  ├─ band[]       { id, name }                      lanes in the arrangement
│  ├─ defs[]       { id, name, hue, note, layers:[{b, what}], links:[{t,p}] }   parts (masters)
│  ├─ structure[]  { id, kind:"sec", def, bars, rep, note }  |  { id, kind:"pause", name, bars, rep, note }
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
- Edit recorded notes in place. Select tab notes, then:
  - Type a fret number (`1` `2` quickly = fret 12).
  - `↑` / `↓` moves the note to the next higher / lower string at the same pitch.
  - `Shift+↑` / `Shift+↓` changes the fret by 1.
  - `←` / `→` selects the previous / next note. `⌫` deletes. `Esc` deselects.
  - The selection bar has the same controls as buttons, for mouse and touch.
- Effects for each part. The picker lists the owner's real rig.
- Voice entry (Web Speech API).
- Theory: chord names and song key estimate.
- Translator: copies parts to another instrument or tuning as a new track. The original track does not change.

## Song structure view

- Parts library (D-012). A part has a name, a color, a note, layers (what each band member plays) and links to recorded tabs.
- The sequence is a list of sections. Each section uses one part and has its own bars, repeats and note. Pauses have their own name.
- Change a part once: all its sections change. "⧉" in a row adds another use of the same part. "duplicate part" makes a new master.
- Band members are the lanes. Click a member in a part card to toggle that layer. Type in the field to say what they play.
- Arrangement graphic: parts row, then one lane per member. Click a block to open its part and highlight its section.
- Bar numbers, total bars and duration (needs bpm).
- "Unplaced tabs" lists recorded parts that no used part links to. "Build from recorded parts" makes one part and one section for each recorded part.
- Old songs migrate on load: same section name → one part. Text after `:` is split on `+` `,` `&` into layers when a piece names an instrument (guitar, bass, drums, keys, synth, vocals, perc). Other pieces go to the part note.
- Part heads in tabs view show where each part is used.

## Output

- Print: tabs (printer default), or the structure chart in A4 landscape: arrangement graphic, band matrix (one row per section, one column per member), linked tabs.
- Print all, or print for one band member. A member copy shows only that lane and that column. Sections where the member does not play show "tacet". Tabs: only parts that the member plays. If a linked track has the member's name (`guitar 1` = `guitar1` = `gtr1`), only that track's tabs print.
- `.txt` export: ASCII tab plus the structure.
- `.json` export and import.
- "Copy as text": structure for chat apps.
- Share link: read-only view, "save to my songs" (D-005).

## Not built yet

- Dark variant of the wood theme.
