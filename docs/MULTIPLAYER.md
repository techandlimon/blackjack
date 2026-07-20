# Multiplayer architecture (stretch)

Blackjack Coach v1 is a **client-only** SPA. Teaching (The Book, session stats) stays local.

## Future shared-table shape

- **Authoritative server** owns shoe, bets, turn order, and settlement.
- **Seats**: one dealer + N player seats; each seat has hands/bets.
- **Client** renders table + local coaching; Book/stats remain per-user (not shared as truth).
- **Leaderboard** requires accounts + persisted adherence — out of scope until multiplayer lands.

## Seat-friendly seams already useful

- Domain modules under `src/domain/` are pure (no React) — shareable with RN or a server.
- `PlayerHand` is already an array (split-ready); extend to `Seat[]` when networking arrives.
- `GameState` in `src/state/` should grow a `seats` collection rather than hard-coding a single player.

## Non-goals for v1

- Lobbies, WebSockets, auth, real-money.
