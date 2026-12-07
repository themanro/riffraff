# riffraff

Quick tab writer and song-structure chart. Vanilla HTML/CSS/JS, no build step.

## Read first

- `docs/kb/` is the knowledge base. Read `docs/kb/README.md` before you change the app.
- Follow the decisions in `docs/kb/decisions.md`. Add a new decision when you make one.
- Follow `docs/kb/design-system.md` for any visual change. Use the wood tokens. Do not add a CSS framework.

## Workflow

- Preview: launch config "riffraff" (python http.server on :8777). Test on `http://localhost:8777/?fresh=N`.
- Increase `?v=N` in `index.html` when `style.css` or `app.js` changes. Add a row to `docs/kb/releases.md`.
- Test both themes (mono, wood) at 1280px and 375px. Check the console for errors.
- Do not commit or push unless the owner says so.
- The repository is public. Do not write personal data in code, docs or commits.
