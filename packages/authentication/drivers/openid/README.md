
# Authentication OpenID driver | The Shelf

This package contains the driver implementation for OpenID. This driver can be used by the [core package](../../core/README.md) for performing the actual operations.

## Installation

```bash
npm install @theshelf/authentication @theshelf/authentication-driver-openid
```

## How to use

The basic set up looks like this.

```ts
import IdentityProvider  from '@theshelf/authentication';
import { OpenIDDriver } from '@theshelf/authentication-driver-openid';

const driver = new OpenIDDriver({/* Configuration options */});
const identityProvider = new IdentityProvider(driver);

// Perform operations with the identityProvider instance
```

## Configuration options

```ts
type OpenIDConfiguration = {
    issuer: string; // URL to the provider
    clientId: string; // provided by the provider
    clientSecret: string; // provided by the provider
    redirectPath: string; // e.g. "/login", resolved against the origin, without a query or fragment
    signingSecret: string; // a high entropy string for hmac, must not be empty
    scope?: string; // space separated, must contain 'openid', defaults to 'openid profile email'
    responseType?: 'code'; // defaults to 'code'
    responseMode?: 'query' | 'form_post'; // defaults to 'form_post'
    allowInsecureRequests: boolean; // only set to true in development
    ttl?: number; // lifetime of a pending login in milliseconds, defaults to 600000 (10 minutes)
};
```

Import the type when you build the configuration separately.

```ts
import type { OpenIDConfiguration } from '@theshelf/authentication-driver-openid';
```

The `redirectPath` can't have a query string or fragment (such as `/login?idp=main` or `/login#main`), because the provider would reject every login. The constructor throws `InvalidRedirectPath` for these.

The `scope` replaces the default, so include every scope that the application needs. Without `profile` or `email`, the provider may leave out the corresponding user information. The constructor throws `InvalidScope` when `openid` isn't one of the scopes.

Some providers only give a refresh token when the `offline_access` scope is requested. Without a refresh token, `refresh` throws `RefreshFailed`. Add the scope to request one:

```ts
const driver = new OpenIDDriver({
    // Other configuration options
    scope: 'openid profile email offline_access'
});
```

The `signingSecret` protects the state of a login against forgery. The constructor throws `InvalidSigningSecret` when it's empty, for example because an environment variable has no value. It doesn't check the length or entropy, so choose a long random value.

The `ttl` must be a finite number above 0. The constructor throws `InvalidTTL` otherwise, for example for the `NaN` that `Number(process.env.LOGIN_TTL)` gives when the variable isn't set.

A login must be completed by the same process that created the login URL, because the pending login secrets are kept in memory. When the secrets are gone (the `ttl` has passed, the process restarted, or the login was already handled), `login` throws `LoginExpired`.

### Configuration errors

`InvalidRedirectPath`, `InvalidScope` and `InvalidSigningSecret` are specific to this driver, so import them from this package. `InvalidTTL` comes from the core. They all extend `AuthenticationError`.

```ts
import { InvalidTTL } from '@theshelf/authentication';
import { InvalidRedirectPath, InvalidScope, InvalidSigningSecret } from '@theshelf/authentication-driver-openid';
```

## Rate limiting

The application must limit the rate of the route that calls `getLoginUrl`, for example per IP address. The driver doesn't do this itself.

This route is open to anonymous visitors, and every call keeps the secrets of a pending login in memory until the login is handled or the `ttl` has passed. There is no maximum, so a client that keeps requesting the route can fill the memory of the process. When the provider supports pushed authorization requests, every call also sends a request to the provider.

A shorter `ttl` frees the memory sooner, but gives users less time to log in. It doesn't replace the rate limit.

## Session expiration

The `expires` of a session follows the access token lifetime (`expires_in`) that the provider gives. When the provider leaves it out, the driver uses the expiration of the ID token instead. If a refresh gives neither, `refresh` throws `RefreshFailed`.

## Pushed authorization requests

The driver sends the login request directly to the provider with a pushed authorization request (PAR) when the provider supports it. The login URL then only refers to that request.

PAR is optional, and providers such as Google and Microsoft Entra ID don't offer it. The driver detects this from the provider's metadata, and puts the request parameters in the login URL instead. No configuration is needed. These logins are also protected by PKCE, a nonce and a signed state.

## Callback cookies

In browsers, the `loginKey` that `getLoginUrl` gives must be [stored in a cookie](../../core/README.md#binding-a-login-to-the-device) and passed to `login`. The application may need other cookies in the callback too, such as the one that [restarts an expired login only once](../../core/README.md#expired-logins).

The `SameSite` attribute of all these cookies depends on the `responseMode`:

* `form_post` (default): the provider sends the user back with a cross-site POST, so the cookies need `SameSite=None; Secure`.
* `query`: the provider redirects the user back, so `SameSite=Lax` is sufficient.

`SameSite=Strict` doesn't work, because the browser doesn't send the cookies when the user comes back from the provider.
