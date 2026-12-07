# Decision log

Newest entries are at the bottom. Format: ID, date, decision, reason, consequence.

## D-001 · 2026-06-25 · No build step, no dependencies
- **Decision:** The app is `index.html` + `style.css` + `app.js`. It uses vanilla JS.
- **Reason:** The app must open from a static host or from the file system. It must be fast to change.
- **Consequence:** Do not add npm packages, bundlers or frameworks. Web fonts from a CDN are permitted.

## D-002 · 2026-06-25 · Cache-bust assets with `?v=N`
- **Decision:** `index.html` loads `style.css?v=N` and `app.js?v=N`.
- **Reason:** GitHub Pages sends `cache-control: max-age=600`. Without a new query, users see old files for 10 minutes.
- **Consequence:** Increase `N` in `index.html` each time that `style.css` or `app.js` changes. Record it in [releases.md](releases.md).

## D-003 · 2026-06-25 · Data stays in the browser
- **Decision:** The app keeps all songs in `localStorage` (key `riffraff.v1`). There is no server.
- **Reason:** No accounts and no back end to maintain.
- **Consequence:** Users move data with `.json` export and import, or with share links (D-005).

## D-004 · 2026-12 · Two themes: mono and wood
- **Decision:** `mono` is black and white, lines only, monospaced. `wood` (internal key `rich`) is the styled theme with pitch-class colors.
- **Reason:** Mono is the clean format for print and text export. Wood is the comfortable everyday look.
- **Consequence:** Print always uses mono styling. Wood-only features (note colors, piano roll) must not be necessary to read a tab.

## D-005 · 2026-12-06 · Share links carry the whole song in the URL hash
- **Decision:** "copy share link" compresses the song (deflate-raw, base64url) into `#s=…`. The link opens a read-only view.
- **Reason:** Band members must open a song with no account and no server.
- **Consequence:** The hash never goes to a server. Links work for others only after the site is pushed to GitHub Pages. Keep the song model compact, because link length grows with the song.

## D-006 · 2026-12-06 · Song structure is a separate view of the same song
- **Decision:** A song has `structure[]` (sections and pauses) next to `tracks[]`. Sections link to parts with `{t, p}` ids.
- **Reason:** The band needs the arrangement. The tabs already exist. A link does not copy data.
- **Consequence:** `linkObjs()` ignores a link to a deleted part. The `.txt` export and print include the structure.

## D-007 · 2026-12-07 · Modern "shadcn-style" look, built in vanilla CSS
- **Decision:** The wood theme copies the modern component-library look (neutral surfaces, hairline borders, soft shadows, segmented controls, pill chips). We build the components ourselves in `style.css`.
- **Reason:** The libraries considered (ObsidianUI, beUI, PanelUI, 21st.dev, HorizonX) need React + Tailwind + a build step, or a paid licence. That conflicts with D-001.
- **Consequence:** Port a component from those libraries by hand when we want it. Use the tokens in [design-system.md](design-system.md). Do not add a CSS framework.

## D-008 · 2026-12-07 · Wood theme is light; the neck stays dark
- **Decision:** Wood uses warm off-white surfaces. The rosewood fretboard is the one dark object on the page.
- **Reason:** The old dark-brown wood theme was too dark and low in contrast.
- **Consequence:** Colors on light surfaces must pass contrast. Use `pcText()` for note text and `pcColor()` for fills. A dark variant of wood is possible later as a token set.

## D-009 · 2026-12-07 · IBM Plex Sans + IBM Plex Mono
- **Decision:** The UI uses IBM Plex Sans. Tabs, tunings and the fretboard labels use IBM Plex Mono. Mono theme uses Plex Mono for everything.
- **Reason:** One type family for UI and tab text. Plex Mono is easy to read for tab digits.
- **Consequence:** Tab text must always be monospaced so that strings align.

## D-010 · 2026-06-25 · Push only on the owner's instruction
- **Decision:** Do not commit or push unless the owner says so. Test every change on the local preview first (`http://localhost:8777/?fresh=N`).
- **Reason:** The live site is used to share songs. Untested changes break shared links.
- **Consequence:** Local work can be many versions ahead of the live site. [releases.md](releases.md) shows the gap.
