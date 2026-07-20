# The BJ Book

Single-player blackjack trainer at [thebjbook.com](https://thebjbook.com/). Play hands, learn basic strategy (“The Book”), and track how you do — epic [TL-209](https://techandlimon.atlassian.net/browse/TL-209).

## Stack

- **Vite + React 18 + TypeScript** (client SPA)
- **State:** `useReducer` + Context in `src/state/` (see `docs/STATE.md`)
- **Domain:** pure modules in `src/domain/` (RN-shareable later)
- Design tokens in `src/styles/tokens.css`
- No backend for v1

## Scripts

```bash
npm install
npm run dev
npm run build
npm test
npm run lint
```

## Docs

- Design mock: `docs/design/blackjack-coach-mock.png`
- State: `docs/STATE.md`
- Multiplayer stretch: `docs/MULTIPLAYER.md`
