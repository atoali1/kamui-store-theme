# Salla Theme

React storefront theme starter kit for [Salla](https://salla.sa) stores —
built with TanStack Start and Vite, rendered server-side in workerd via
`@salla.sa/twilight-theme-engine`.

## Quick start

You need pnpm 10 and Node.js 22 (22.22.2 or later), 24 (24.15.0 or later) or 26+.

On this Windows workspace, run the launcher from the project directory. It uses
the workspace-local Node.js if present and starts a development server:

```powershell
.\dev.cmd
```

To use a different port, run `.\dev.cmd --port 5174` and use that port in the
preview URLs below.

On a machine with the toolchain on `PATH`, install the locked dependencies and
start the same server with the [official Salla CLI](https://docs.salla.dev/twilight/react/local-development/run-locally):

```bash
npm install -g @salla.sa/cli
salla theme doctor
pnpm install --frozen-lockfile
salla theme dev --no-open
```

The CLI uses the public [Raed demo store](https://docs.salla.dev/twilight/react/local-development/link-a-store)
(`VITE_STORE_DOMAIN=1510890315` in the ignored `.env`). Local development uses
live demo data and works without a Salla account.

If the first request shows **Store Unavailable**, reload after the dev server
has started. The storefront needs an internet connection to fetch demo data
from Salla.

- [Arabic storefront](http://localhost:5173/ar?editor=off)
- [English storefront](http://localhost:5173/en?editor=off)
- [Local theme editor](http://localhost:5173/__twilight/editor)

## Project structure

- `app/` contains the storefront routes, React component overrides, hooks, and styles.
- `locales/` contains the Arabic and English translations.
- `twilight.json` defines the merchant settings and storefront components.
- `tests/` contains the official starter's Vitest suite.
- `pnpm-lock.yaml` records the resolved dependency versions.

## Scripts

| Script                | Description                         |
| --------------------- | ----------------------------------- |
| `pnpm dev`            | Start the Vite dev server (workerd) |
| `pnpm build`          | Production build                    |
| `pnpm preview`        | Preview the production build        |
| `pnpm typecheck`      | TypeScript type checking            |
| `pnpm test`           | Run the test suite (Vitest)         |
| `pnpm check:manifest` | Validate `twilight.json`            |

## Deployment

Salla builds and publishes your theme on its own infrastructure — push to your
theme repository and the platform takes it from there. No deploy configuration,
credentials, or server runtime settings ship with this starter kit.
