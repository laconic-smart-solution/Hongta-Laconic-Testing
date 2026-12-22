# Hongta-Laconic-Testing

Monorepo: Spring Boot API at the root, React frontend in `web/`.

| Path | What |
| --- | --- |
| `pom.xml`, `src/` | Spring Boot API (Java 21, port 8088) |
| `web/` | React + Vite frontend (port 5173 in dev), see [web/README.md](web/README.md) |
| `client/` | Old client, served by the API |

## Run

1. Copy `.env.example` to `.env`, fill it in, then run `run.bat`.
2. In `web/`: `yarn install`, then `yarn dev`.

## Build

`build.bat` builds both: `target/hongta-api-0.1.0.jar` and `web/dist/`.
Tests are skipped there; run them with `mvnw.cmd test`.
