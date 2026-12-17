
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
    redirectPath: string; // e.g. "/login", resolved against the origin
    signingSecret: string; // a high entropy string for hmac
    responseType?: 'code'; // defaults to 'code'
    responseMode?: 'query' | 'form_post'; // defaults to 'form_post'
    allowInsecureRequests: boolean; // only set to true in development
    ttl?: number; // lifetime of a pending login in milliseconds, defaults to 3600000 (1 hour)
};
```

A login must be completed by the same process that created the login URL, because the pending login secrets are kept in memory. When the secrets are gone (the `ttl` has passed, the process restarted, or the login was already handled), `login` throws `LoginExpired`.