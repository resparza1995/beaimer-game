# BeAimer API

Backend serverless for BeAimer, implemented with Supabase Edge Functions.

## Available Functions

### `submit-score`

- Path: `supabase/functions/submit-score`
- Purpose: receives a validated score submission and stores it in the `leaderboard` table.

## Local Development

1. Install and authenticate the Supabase CLI.
2. Configure the required environment variables in your local Supabase environment.
3. Serve or deploy the function from this folder:

```bash
supabase functions serve submit-score
supabase functions deploy submit-score
```

## Notes

- Score submission is intended to go through the Edge Function rather than direct public inserts.
- Sensitive credentials must be provided through environment variables or deployment secrets, never committed to the repository.
