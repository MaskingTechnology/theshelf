# Authentication

Specifics of the authentication concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

## Core (`core/src`)

- `IdentityProvider.disconnect` waits for a pending `connect` before it checks the state, and does not throw its error. A second `connect` joins the pending one. The other facades do not do this.
- `Session.key` and `Session.requester` are never set by drivers; the consuming application fills them in.
- `utils/generateId.ts` is exported so drivers can create session ids.
- `SecretManager.ts` is exported so drivers can keep the secrets of pending logins. It holds them in memory, per process. The driver starts it in `connect` and stops it in `disconnect`, which also drops all secrets, even when it was never started. Its constructor throws `InvalidTTL` for a TTL that is not finite and `> 0`, because secrets would never expire with `NaN`. The OpenID driver passes its `ttl` on, so its constructor throws it too.
- `SecretManager.size` includes expired secrets until the cleanup, which runs every minute after `start`, removes them.
- `SecretManager` has a default TTL of 10 minutes and deliberately no maximum number of secrets, because dropping the oldest would let an attacker push out the logins of real users. Limiting the rate of `getLoginUrl` is up to the application.
- `getLoginUrl` gives a `loginKey` next to the URL. It stays on the device that started the login (a cookie in browsers) and is passed back to `login`. Comparing it is up to the driver; the core only passes it on.

## OpenID driver (`drivers/openid/src`)

- `connect` runs discovery. Login uses the authorization code flow with PKCE (S256) and a nonce. The scope is `openid profile email`, unless the configured `scope` replaces it.
- `InvalidRedirectPath`, `InvalidScope` and `InvalidSigningSecret` are defined in this driver, because only its configuration needs them. `InvalidTTL` comes from the core.
- The constructor throws `InvalidRedirectPath` for a `redirectPath` with a query or fragment. `openid-client` strips both from the redirect URL in the token request, so it would differ from the one in the login request and the IDP would reject the code.
- The constructor throws `InvalidScope` for a `scope` without `openid`. It compares whole scopes, so `openid2` does not count. Some IDPs only give a refresh token for the `offline_access` scope, which is not in the default.
- The constructor throws `InvalidSigningSecret` for an empty `signingSecret`, because anyone could then sign a `state`. It deliberately checks no minimum length.
- `getLoginUrl` uses a pushed authorization request (PAR) when the metadata of the IDP has an endpoint for it. Otherwise it falls back to a normal authorization URL, which makes the request parameters (including `state`, `nonce` and the PKCE challenge, but never the verifier or login key) visible in the URL. A failing PAR request does not fall back.
- `getLoginUrl` throws `NotConnected` when the driver is disconnected after waiting for the IDP. Otherwise the secret would be kept after `disconnect`. If it has reconnected by then, the login continues normally.
- `state` is a random payload plus an HMAC-SHA512 signature made with `signingSecret`.
- The PKCE verifier, nonce and login key are kept per `state` in the core's `SecretManager`, so the process that produced the login URL must also handle the login.
- `login` throws `LoginExpired` only for a correctly signed `state` without a secret, because applications restart the login on it. An invalid `state`, or a missing or different login key, stays a plain `LoginFailed`. A rejected login key also uses up the pending login.
- `login` sets `subject` to the `sub` claim of the ID token. It is only unique within one IDP.
- `login` succeeds when the IDP leaves out `name`, `nickname`, `picture` or `email`; they are then `undefined` in the identity.
- `login` sets `email_verified` to `true` only for the claim `true` or `'true'`, because an IDP may send it as a string. Anything else, including a missing claim, gives `false`.
- `refresh` keeps `id`, `requester` and `identity`, but not `key`. The refresh token is replaced when the IDP sends a new one, and kept otherwise.
- `refresh` throws `RefreshFailed` when the new ID token has another `sub` than the session, or when the session has no `subject` because the application stored it before that field existed. Without a new ID token there is nothing to compare, and the refresh succeeds.
- `login` and `refresh` take `expires` from the access token lifetime (`expires_in`), because the session holds the access token. An IDP may leave that out; then the `exp` of the ID token is used. An IDP may also leave out the ID token when refreshing; without either, `refresh` throws `RefreshFailed`.
- `logout` ignores revocation failures (`Promise.allSettled`).
- Errors from `openid-client` are wrapped with the original as `cause`: in `LoginFailed` by `getLoginUrl` and `login`, and in `RefreshFailed` by `refresh`. Drivers never throw `AuthenticationError` itself, because it is only the base class. `LoginFailed` and `RefreshFailed` take a short reason instead of a finished message; for a wrapped error, that is only the error code. `connect` does not wrap them.

## Tests

- The core has no memory driver, so its tests run against `core/test/mocks/Driver.mock.ts`.
- The OpenID driver tests run the real `openid-client` against a local HTTP server, `drivers/openid/test/mocks/IdentityServer.mock.ts`. It checks the client credentials, PKCE verifier and redirect URL, but it is not a certified provider: behaviour of a real IDP remains unverified.

## Security rules

- Never log `login` data, login keys, tokens or secrets. Never log the `cause` of an error or copy it into a message, as it can hold tokens and claims. `IdentityProvider` logs only the origin and the session id.
- Keep the `state` signature and login key checks constant-time (`timingSafeEqual`).
- Never accept a login without its login key, as that allows login CSRF.
- Keep secrets single use: `SecretManager.get` deletes the entry it returns.
- `allowInsecureRequests: true` disables HTTPS enforcement towards the IDP. It is only for local development.
