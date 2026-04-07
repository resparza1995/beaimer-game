# BeAimer Game

BeAimer is a browser-based aim trainer focused on precision, pace, and clean visual feedback.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Game Modes

- Challenge Mode: 3 lives and increasing speed over time.
- Training Mode: infinite practice with less pressure.

## Features

- Adjustable speed multiplier and audio settings
- Live accuracy, hit count, timer, and CPM metrics
- Leaderboard integration through the backend Edge Function
- Local persistence for player settings

## Project Structure

- `src/core/`: gameplay loop and target lifecycle
- `src/ui/`: menus, overlays, audio, and effects
- `src/constants/`: mode configuration
- `src/lib/`: external service clients
- `public/`: static assets

## Build

```bash
npm run build
```
