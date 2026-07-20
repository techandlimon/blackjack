# Game state

Play state lives in `src/state/` via **`useReducer` + React Context** (`GameProvider` / `useGame`).

- **Transitions** (`transitions.ts`) — pure functions for deal/hit/stand/double/split/insurance
- **Reducer** (`gameReducer.ts`) — actions + Book adherence tracking
- **Domain** (`src/domain/`) — still framework-agnostic

UI (table, Book panel, KPIs, pages) all read/dispatch through `useGame()`. Session stats persist in `localStorage` (`blackjack-coach-session-v1`).
