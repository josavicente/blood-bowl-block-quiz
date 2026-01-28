# Blood Bowl Blocking Quiz

Interactive quiz to practice Blood Bowl blocking math. Each round gives you a randomized pitch scenario with assists, blocked players, and strength totals. Your job: mark the assists, pick the number of block dice, and decide who chooses the result.

## Features
- Randomized scenarios on a 5×5 pitch with attacker/defender assists.
- Per-team player count control (1–3 or random).
- Instant feedback with a step-by-step explanation.
- Scoreboard with best, average, and session history persisted in localStorage.
- English and Spanish UI.

## How to Play
1. Click team players (?) to mark who is assisting.
2. Choose the number of block dice and who chooses the result.
3. Submit to see the explanation and move to the next scenario.

Quick rules (as shown in the app):
- Equal strength → 1 die
- Stronger side → 2 dice
- More than 2× strength → 3 dice

## Getting Started
```bash
npm install
npm run dev
```

Open the local dev server URL shown in your terminal.

## Scripts
- `npm run dev` — start the Vite dev server
- `npm run build` — production build
- `npm run preview` — preview the production build locally
- `npm run lint` — run ESLint

## Tech Stack
- React 19
- Vite 7
- ESLint 9
