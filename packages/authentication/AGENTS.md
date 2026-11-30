# AGENTS.md

Guidance for agents working in the **authentication** concern. Read the root [AGENTS.md](../../AGENTS.md) first; this file only adds what is specific to authentication.

## Packages

| Path | Published as | Purpose |
|---|---|---|
| `core` | `@theshelf/authentication` | `IdentityProvider` facade, `Driver` interface, session types, errors |
| `drivers/openid` | `@theshelf/authentication-driver-openid` | OpenID Connect driver built on `openid-client` |

The core peers on `@theshelf/logging`. The OpenID driver peers on the core and has `openid-client` as its only runtime dependency.

Unlike most cores, this one ships **no in-memory driver** and neither package has tests.

## Flow

1. `getLoginUrl(origin)` returns the IDP login URL. The redirect URI is `redirectPath` resolved against `origin`.
2. The IDP redirects back to the application, which passes the callback parameters to `login(origin, data)`.
3. `login` returns a `Session` holding the identity and tokens.
4. `refresh(session)` returns a new session with fresh tokens, keeping `id`, `requester` and `identity`.
5. `logout(session)` revokes the tokens.

Every operation except `connect`/`disconnect` requires a connection. `IdentityProvider` throws `NotConnected` otherwise.

## Core (`core/src`)

- `definitions/interfaces.ts`: the `Driver` interface. Changing it is a breaking change for every driver, so update the OpenID driver in the same change.
- `definitions/types.ts`: `Identity` and `Session`. `Session.key` and `Session.requester` are never set by drivers; the consuming application fills them in. `refreshToken` is optional.
- `IdentityProvider.ts`: delegates to the driver and wraps each call with debug/error logging through an optional `Logger`. Follow the same try/log/rethrow shape when adding operations.
- `errors/`: everything extends `AuthenticationError`. Drivers throw `LoginFailed`, `RefreshFailed` and `NotConnected` from the core rather than defining their own.
- `utils/generateId.ts`: exported so drivers can create session ids (`crypto.randomUUID`).

## OpenID driver (`drivers/openid/src`)

- `OpenID.ts` is exported as `OpenIDDriver`. It uses discovery on `connect`, then the authorization code flow with PKCE (S256), a nonce, and pushed authorization requests (`buildAuthorizationUrlWithPAR`). Scope is fixed to `openid profile email`.
- `state` is a random payload plus an HMAC-SHA512 signature using `signingSecret`, verified with `timingSafeEqual` on login.
- `SecretManager.ts` keeps the PKCE verifier and nonce per `state` in memory, with a TTL (default one hour, `ttl` option) and a cleanup timer started on `connect` and stopped on `disconnect`. Secrets are single use: `get` deletes the entry. Because the store is in-process, a login must be handled by the same process that produced the login URL.
- `logout` revokes the access and refresh tokens with `Promise.allSettled`, so revocation failures are ignored.

## Security rules

- Never log `login` data, tokens or secrets. `IdentityProvider.login` deliberately logs only the origin, and errors log only the session id.
- Keep the state signature check constant-time and keep secrets single use.
- `allowInsecureRequests: true` disables HTTPS enforcement towards the IDP. It is only for local development.

## Working here

```bash
npm run review -w packages/authentication/core
npm run review -w packages/authentication/drivers/openid
```

Build the core before the driver, since the driver type-checks against the core's `dist/`. The root `npm run review` handles this order.

When the API or configuration changes, update `core/README.md` or `drivers/openid/README.md`. The concern-level `README.md` describes the flow and lists the packages.
