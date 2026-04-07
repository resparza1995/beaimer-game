# BeAimer

BeAimer is a lightweight browser aim trainer with a small serverless backend for leaderboard submission.

## Repository Structure

- `beaimer-game/`: Vite frontend with the game, UI, and leaderboard client
- `beaimer-api/`: Supabase Edge Function used for validated score submission

## Quick Start

Frontend:

```bash
cd beaimer-game
npm install
npm run dev
```

Backend:

```bash
cd beaimer-api
supabase functions serve submit-score
```

## Tech Stack

- Vite
- Vanilla JavaScript
- HTML5 Canvas
- Supabase Edge Functions

## Development Notes

- Keep credentials and deployment secrets out of the repository.
- Use environment variables for local and production configuration.
- The frontend and backend can be developed independently, but leaderboard submission depends on the Edge Function.
