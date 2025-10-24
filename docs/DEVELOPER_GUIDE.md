# Developer Setup

## Prerequisites
- Node.js 18+
- npm 9+

## Install & Run
```bash
npm install
npm run build
npm run dev            # runs the GameEngine bootstrap placeholder
npm run test:run       # executes all tests
```

React UI components live under `src/ui`. Engine logic and types are in `src/engine`, `src/managers`, `src/cards`, and `src/types`.

## Testing
- Unit tests (`*.test.ts`) cover managers, cards, and validator logic.
- Integration tests (`tests/integration`) simulate multi-step flows.
- UI tests (`tests/ui`) exercise React components with Vitest + Testing Library.

To focus on a subset:
```bash
npx vitest --run tests/integration
```

## Code Style
- Strict TypeScript with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- Prefer immutable updates via helpers in `src/utils/state.ts`.
- Keep card effects pure—return a new `GameState` clone.

Contributions should include tests and documentation updates when behavior changes.
