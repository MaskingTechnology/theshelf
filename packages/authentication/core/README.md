
# Authentication core | The Shelf

This package contains the definition of the authentication flow. It uses a interchangeable driver system for performing the actual operations.

## Installation

```bash
npm install @theshelf/authentication
```

## How to use

The basic set up looks like this.

```ts
import IdentityProvider from '@theshelf/authentication';
import driver from '/path/to/driver';

const identityProvider = new IdentityProvider(driver);

// Optionally, pass a logger from @theshelf/logging as second argument
// const identityProvider = new IdentityProvider(driver, logger);

// Perform operations with the identityProvider instance
```

## Operations

```ts
import type { LoginRequest, Session } from '@theshelf/authentication';

// Open connection
await identityProvider.connect();

// Close connection
// Waits for a pending connect first, so it also works while still connecting
await identityProvider.disconnect();

// Request the URL of the login page, and the key that binds the login to the device
// The origin is the application's origin (e.g. "https://application.com"),
// used to build the redirect URL the IDP sends the user back to
// Throws `LoginFailed` if not successful
const { url, loginKey }: LoginRequest = await identityProvider.getLoginUrl(origin);

// Handle a login and get a session
// The data contains the parameters the IDP sent to the redirect URL
// The login key comes from the device that started the login, see below
// Throws `LoginFailed` if not successful, or `LoginExpired` if the login can be restarted
const firstSession: Session = await identityProvider.login(origin, data, loginKey);

// Refresh a session
// The result has no `key`, see below
// Throws `RefreshFailed` if not successful
const secondSession: Session = await identityProvider.refresh(firstSession);

// Logout
await identityProvider.logout(secondSession);
```

All operations, except connecting and disconnecting, throw `NotConnected` when the identity provider isn't connected. All errors extend `AuthenticationError`.

When the identity provider causes the failure, the original error is available as `cause`. Don't log it, because it can contain tokens and user data.

### Binding a login to the device

A login must be completed by the device that started it. Otherwise an attacker can send the callback of their own login to a victim, who then continues in the attacker's account. To prevent this, `getLoginUrl` gives a `loginKey` that stays on the device that started the login, and is passed back to `login`. The login fails with `LoginFailed` if the key is missing or belongs to another login.

Browsers keep the key in a cookie. Other clients, such as mobile or desktop apps, keep it in their own storage and send it along when completing the login.

This example for browsers uses the request and response of Node.js. The `parseCookies` function stands for the cookie parser of your application.

```ts
// When starting the login
const { url, loginKey } = await identityProvider.getLoginUrl(origin);

response.setHeader('Set-Cookie', `__Host-login=${loginKey}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=None`);
response.writeHead(302, { location: url });
response.end();

// When handling the callback
const loginKey: string | undefined = parseCookies(request)['__Host-login'];
const session = await identityProvider.login(origin, data, loginKey);

response.setHeader('Set-Cookie', '__Host-login=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None');
```

* Always take the key from the device that completes the login, such as from its cookie. Never put it in the login or redirect URL, or take it from the callback data, because that removes the protection.
* The required `SameSite` value depends on how the IDP sends the user back, see the documentation of the driver.
* The cookie holds one login. Starting another login in the same browser replaces it, so only the last one can be completed.

### Expired logins

`login` throws `LoginExpired` when the pending login is no longer known, for example because the user took too long or the application restarted. It extends `LoginFailed`. The application can recover by sending the user to a new login URL.

```ts
import { LoginExpired } from '@theshelf/authentication';

try
{
    const session = await identityProvider.login(origin, data, loginKey);
}
catch (error)
{
    if (error instanceof LoginExpired && alreadyRetried === false)
    {
        const { url, loginKey } = await identityProvider.getLoginUrl(origin);

        // Store the new login key and redirect the user to the URL
    }
}
```

Restart a login only once, for example by tracking it in a short-lived cookie. Otherwise the user can end up in a redirect loop when the login keeps expiring.

The application reads this cookie when handling the callback, so it needs the same `SameSite` value as the cookie with the login key. With the wrong value the browser doesn't send it, and the redirect loop can still happen.

### Refreshed sessions

`refresh` returns a new session and leaves the given one unchanged. The new session is built as follows.

| Field | After a refresh |
| --- | --- |
| `id`, `requester`, `identity` | Kept |
| `accessToken`, `expires` | Replaced |
| `refreshToken` | Replaced if the IDP sends a new one, kept otherwise |
| `key` | Dropped, so it's `undefined` |

The key is dropped on purpose. It belongs to the application, and a refreshed session should get a new one, so that the old key can be retired. Set the new key before storing the session, otherwise it's stored under `undefined`.

In this example, `createKey` and `sessions` stand for the key generation and session storage of your application.

```ts
const refreshed = await identityProvider.refresh(session);
const key = createKey();

await sessions.save(key, { ...refreshed, key });
await sessions.remove(session.key);

// Give the new key to the client
```

## Creating a driver

A driver implements the `Driver` interface. Its `login` must reject a missing or different `loginKey`, because the core doesn't check it. The core provides two helpers for this.

```ts
import { SecretManager, generateId } from '@theshelf/authentication';

// Create a unique session id
const id: string = generateId();

// Keep the secrets of pending logins in memory
// The TTL is in milliseconds and defaults to 600000 (10 minutes)
// Throws `InvalidTTL` if it's not a finite number above 0
const secretManager = new SecretManager<MySecret>(ttl);

// Start cleaning up expired secrets (when connecting)
secretManager.start();

// Store a secret
secretManager.set(key, secret);

// Get and remove a secret
// Gives undefined if it's unknown, expired or already used
const secret: MySecret | undefined = secretManager.get(key);

// Get the number of secrets in memory
// Includes expired secrets that haven't been cleaned up yet
const size: number = secretManager.size;

// Stop cleaning up and remove all secrets (when disconnecting)
secretManager.stop();
```

## Types

All types below can be imported from this package.

```ts
import type { Identity, LoginRequest, Session, Token } from '@theshelf/authentication';
```

The login request has the following structure.

```ts
type LoginRequest = {
    url: string;
    loginKey: string;
};
```

The session has the following structure.

```ts
type Session = {
    id: string;
    key?: string;
    requester?: unknown;
    identity: Identity;
    accessToken: Token;
    refreshToken?: Token;
    expires: Date;
};
```

Every session has a unique key that will be provided to external clients. This key is an unrelated hash value that contains no session information. It's only used for referencing and storage. The key isn't set by the driver, but by the application.

The requester represents the actual logged in user retrieved from the identity information (the `subject`), and can be stored in the session for quick reference. The full Identity structure looks like this.

```ts
type Identity = {
    subject: string;
    name: string | undefined;
    nickname: string | undefined;
    picture: string | undefined;
    email: string | undefined;
    email_verified: boolean;
};
```

Use the `subject` to identify a user, not the `email`. An email address can change or be given to someone else, while the subject stays the same.

* A subject is only unique within one identity provider. Store it together with the provider when your application uses more than one.
* It's case-sensitive and has no fixed format, so store and compare it exactly as given.
* Some providers give the same user a different subject per registered application (client), so it can change when you register a new one.

Sessions that were stored before the `subject` existed can't be refreshed. `refresh` throws `RefreshFailed` for them, so those users have to log in again.

The `name`, `nickname`, `picture` and `email` are `undefined` when the identity provider doesn't provide them. A missing email verification gives `false`.

The `expires` is the moment the access token stops working. Refresh the session before then to keep using it. It's an estimate when the identity provider doesn't give the lifetime of the access token, see the documentation of the driver.

The access and refresh tokens can be of any type, but is always represented as string. This depends on the configured implementation. In most cases this will be a JWT. The refresh token is optional, because not every IDP provides one.

```ts
type Token = string;
```
