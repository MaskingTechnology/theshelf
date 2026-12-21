# Authentication

Specifics of the authentication concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

## Core (`core/src`)

- `Session.key` and `Session.requester` are never set by drivers; the consuming application fills them in.
- `utils/generateId.ts` is exported so drivers can create session ids.
- `SecretManager.ts` is exported so drivers can keep the secrets of pending logins. It holds them in memory, per process. The driver starts it in `connect` and stops it in `disconnect`, which also drops all secrets.

## OpenID driver (`drivers/openid/src`)

- `connect` runs discovery. Login uses the authorization code flow with PKCE (S256), a nonce and pushed authorization requests (PAR). The scope is fixed to `openid profile email`.
- `state` is a random payload plus an HMAC-SHA512 signature made with `signingSecret`.
- The PKCE verifier and nonce are kept per `state` in the core's `SecretManager`, so the process that produced the login URL must also handle the login.
- `login` throws `LoginExpired` only for a correctly signed `state` without a secret, because applications restart the login on it. An invalid `state` stays a plain `LoginFailed`.
- `refresh` keeps `id`, `requester` and `identity`, but not `key`. The refresh token is replaced when the IDP sends a new one, and kept otherwise.
- `refresh` takes `expires` from the ID token. An IDP may leave that out when refreshing; then the access token lifetime (`expires_in`) is used, and without that it throws `RefreshFailed`.
- `logout` ignores revocation failures (`Promise.allSettled`).
- Errors from `openid-client` are rethrown as-is, so a failed login or refresh is not always a `LoginFailed` or `RefreshFailed`.

## Tests

- The core has no memory driver, so its tests run against `core/test/mocks/Driver.mock.ts`.
- The OpenID driver tests run the real `openid-client` against a local HTTP server, `drivers/openid/test/mocks/IdentityServer.mock.ts`. It checks the client credentials, PKCE verifier and redirect URL, but it is not a certified provider: behaviour of a real IDP remains unverified.

## Security rules

- Never log `login` data, tokens or secrets. `IdentityProvider` logs only the origin and the session id.
- Keep the `state` signature check constant-time (`timingSafeEqual`).
- Keep secrets single use: `SecretManager.get` deletes the entry it returns.
- `allowInsecureRequests: true` disables HTTPS enforcement towards the IDP. It is only for local development.
