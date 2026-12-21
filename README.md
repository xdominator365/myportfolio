# Harshit Yadav, 365 steps down

A personal site built as a Delhi stepwell. Each of its 365 steps is one real day of the
365 Days Consistency Challenge (13 Nov 2023 to 10 Jan 2025): six steps for Monday to Saturday,
then a corner landing for the Sunday rest.

## Where things live

| To change | Edit |
|---|---|
| The letter, chapters, daily routine, films, new posts, "stuck on something" lines | `src/well/life.js` |
| The 365 days (number, date, YouTube id, line) | `src/well/days.json` |
| Jobs, projects, certificates, contact details, ntfy topics | `src/data/content.js` |
| Colours, type and spacing | `src/well/tokens.css` |
| Shape of the well | `src/well/geometry.js` |
| Light, stone, water, camera | `src/well/scene.js` |

The light follows the real position of the sun over Delhi (`src/well/sun.js`).
The previous design is still in `src/components`, `src/hooks` and `src/styles.css`, unused.

## Develop

```bash
npm install
npm run dev
```

Pushing to `main` deploys through `.github/workflows/deploy.yml`.
