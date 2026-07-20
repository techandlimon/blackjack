# Blackjack Coach

Single-player blackjack trainer (web). Play hands, learn basic strategy (“The Book”), and track how you do — see epic [TL-209](https://techandlimon.atlassian.net/browse/TL-209).

## Stack

- **Vite + React 18 + TypeScript** (client SPA)
- Design tokens in `src/styles/tokens.css` (dark charcoal / felt / gold — mock direction)
- Game helpers under `src/helpers/` stay framework-agnostic so they can move into a shared package for a future React Native app
- **No backend** for v1 (local play + stats later)

Not Next.js — earlier tooling was a Webpack CRA leftover.

## Scripts

```bash
npm install
npm run dev    # local app
npm run build  # production bundle
npm test       # vitest
npm run lint   # eslint
```

## Design mock

See `docs/design/blackjack-coach-mock.png`.

## Current status

Rules engine ([TL-210](https://techandlimon.atlassian.net/browse/TL-210)): soft/hard totals, naturals, dealer auto-play (H17), settle, domain tests. Next: casino actions ([TL-211](https://techandlimon.atlassian.net/browse/TL-211)).
