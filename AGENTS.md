# AGENTS.md

Guidance for agents working in **The Shelf**: a monorepo of configurable TypeScript packages for common backend concerns, published under the `@theshelf/*` scope.

## Architecture

Every concern follows the same **core + drivers** pattern:

- **Core** (`packages/<concern>/core`, published as `@theshelf/<concern>`) defines a generic interface and a facade class that delegates to an injected driver. Most cores ship an in-memory driver for testing.
- **Drivers** (`packages/<concern>/drivers/<name>`, published as `@theshelf/<concern>-driver-<name>`) implement that interface for a specific technology. They depend on the core only as a peer dependency.

```ts
const driver = new MemoryDriver();
const cacheStore = new CacheStore(driver);
await cacheStore.connect();
```

| Concern | Purpose | Drivers |
|---|---|---|
| `authentication` | Identity provider login/session flow | `openid` |
| `caching` | Key/value caching with TTL | `redis` |
| `database` | Plain CRUD storage, no relational querying | `mongodb` |
| `events` | Publish/subscribe event broker | `kafka` |
| `files` | File storage | `s3` |
| `http` | Outgoing HTTP requests | none |
| `logging` | Application logging (console, memory, void in core) | `database` |
| `notification` | Push notifications | `webpush` |
| `validation` | Data validation | `zod` |
| `connection` | Monitors and restores connections of any connectable package (no drivers) | none |

Cross-package dependencies are peer dependencies (for example, most cores peer on `@theshelf/logging`). Each package's `README.md` documents its API and configuration; read it before changing that package.

## Repository layout

- npm workspaces, declared in the root `package.json`. A new package must be added there, with cores listed before drivers.
- Each package has `src/` (compiled to `dist/`), an optional `test/` with `*.spec.ts` files and `fixtures/`, a `tsconfig.json` extending the root one, and its own `README.md`.
- All packages share one version, bumped together at release.
- Requires Node.js >= 22.9. CI runs on Node 22, 24 and 26.

## Commands

Run from the root to target every workspace, or add `-w <path>` (for example `-w packages/caching/core`) to target one.

| Command | What it does |
|---|---|
| `npm run build` | Compile with `tsc` into `dist/` |
| `npm run lint` | ESLint |
| `npm run test` | Vitest (only packages that have tests, mainly cores) |
| `npm run review` | Build + lint. This is what CI runs, so it must pass |
| `npm run clean` | Remove `dist/` |

Coverage per package: `npm run test-coverage -w <path>`.

## Code conventions

TypeScript is strict ESM (`module: nodenext`), so relative imports carry a `.js` extension. ESLint (`eslint.config.mjs`) uses the recommended, strict and stylistic typescript-eslint presets, plus:

- Allman brace style and mandatory semicolons.
- `import type` for type-only imports.
- No `console`. Use the logging package.

## Before finishing a change

1. Run `npm run review` and `npm run test` for the affected packages.
2. Update the package README when the public API or configuration changes.
