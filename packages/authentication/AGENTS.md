# Authentication

Specifics of the authentication concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

## Core (`core/src`)

- `Session.key` and `Session.requester` are never set by drivers; the consuming application fills them in.
- `utils/generateId.ts` is exported so drivers can create session ids.

## OpenID driver (`drivers/openid/src`)

- `connect` runs discovery. Login uses the authorization code flow with PKCE (S256), a nonce and pushed authorization requests (PAR). The scope is fixed to `openid profile email`.
- `state` is a random payload plus an HMAC-SHA512 signature made with `signingSecret`.
- `SecretManager.ts` keeps the PKCE verifier and nonce per `state` in memory, so the process that produced the login URL must also handle the login.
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
