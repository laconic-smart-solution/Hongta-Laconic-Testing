# Hongta-Laconic-Web

React frontend for HONGTA Tracker. Behavior reference is `Hongta-Laconic-Testing`. Styling is Tailwind + shadcn/ui.

The UI talks to the Spring API in Testing (`/api/v1/...` on port **8088**). In `yarn dev`, Vite proxies `/api` to that server.

## Scripts

```bash
yarn install
yarn dev
yarn typecheck
yarn build
```

## Run

1. Start the Testing API on `http://localhost:8088`.
2. `yarn dev` in this folder (port 5173).
3. Sign in with a real API user (JWT is stored in `sessionStorage`).
