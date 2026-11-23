# Hongta-Laconic-Web

Frontend-only React rewrite of HONGTA Tracker. Behavior reference is `Hongta-Laconic-Testing`. Styling is Tailwind + shadcn/ui only, using the same theme tokens as Testing.

## Scripts

```bash
yarn install
yarn dev
yarn typecheck
yarn build
```

## Mock login

- `demo@hongta.local` / `hongta123` — full access
- `new@hongta.local` / `123456789` — forced password change
- `profile@hongta.local` / `hongta123` — profile setup

Mocks live in `src/shared/services` only. Queries and UI are real.
