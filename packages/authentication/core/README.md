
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
import { Session } from '@theshelf/authentication';

// Open connection
await identityProvider.connect();

// Close connection
await identityProvider.disconnect();

// Request the URL of the login page
// The origin is the application's origin (e.g. "https://application.com"),
// used to build the redirect URL the IDP sends the user back to
const loginUrl: string = await identityProvider.getLoginUrl(origin);

// Handle a login and get a session
// The data contains the parameters the IDP sent to the redirect URL
// Throws `LoginFailed` if not successful, or `LoginExpired` if the login can be restarted
const firstSession: Session = await identityProvider.login(origin, data);

// Refresh a session
// Throws `RefreshFailed` if not successful
const secondSession: Session = await identityProvider.refresh(firstSession);

// Logout
await identityProvider.logout(secondSession);
```

All operations, except connecting and disconnecting, throw `NotConnected` when the identity provider isn't connected. All errors extend `AuthenticationError`.

### Expired logins

`login` throws `LoginExpired` when the pending login is no longer known, for example because the user took too long or the application restarted. It extends `LoginFailed`. The application can recover by sending the user to a new login URL.

```ts
import { LoginExpired } from '@theshelf/authentication';

try
{
    const session = await identityProvider.login(origin, data);
}
catch (error)
{
    if (error instanceof LoginExpired && alreadyRetried === false)
    {
        const loginUrl = await identityProvider.getLoginUrl(origin);

        // Redirect the user to the login URL
    }
}
```

Restart a login only once, for example by tracking it in a short-lived cookie. Otherwise the user can end up in a redirect loop when the login keeps expiring.

## Creating a driver

A driver implements the `Driver` interface. The core provides two helpers for this.

```ts
import { SecretManager, generateId } from '@theshelf/authentication';

// Create a unique session id
const id: string = generateId();

// Keep the secrets of pending logins in memory
// The TTL is in milliseconds and defaults to 3600000 (1 hour)
const secretManager = new SecretManager<MySecret>(ttl);

// Start cleaning up expired secrets (when connecting)
secretManager.start();

// Store a secret
secretManager.set(key, secret);

// Get and remove a secret
// Gives undefined if it's unknown, expired or already used
const secret: MySecret | undefined = secretManager.get(key);

// Stop cleaning up and remove all secrets (when disconnecting)
secretManager.stop();
```

## Types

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

The requester represents the actual logged in user retrieved from the identity information (email), and can be stored in the session for quick reference. The full Identity structure looks like this.

```ts
type Identity = {
    name: string;
    nickname: string | undefined;
    picture: string | undefined;
    email: string;
    email_verified: boolean;
};
```

The access and refresh tokens can be of any type, but is always represented as string. This depends on the configured implementation. In most cases this will be a JWT. The refresh token is optional, because not every IDP provides one.

```ts
type Token = string;
```
