
import type { Session } from '@theshelf/authentication';

import { OpenIDDriver } from '../../src/index.js';

import { identityServer } from './identityServer.fixture.js';
import { VALUES } from './values.fixture.js';

type Configuration = ConstructorParameters<typeof OpenIDDriver>[0];

function disconnected(options: Partial<Configuration> = {}): OpenIDDriver
{
    return new OpenIDDriver({
        issuer: identityServer.issuer,
        clientId: VALUES.CLIENT.id,
        clientSecret: VALUES.CLIENT.secret,
        redirectPath: VALUES.REDIRECT_PATH,
        signingSecret: VALUES.SIGNING_SECRETS.OWN,
        allowInsecureRequests: true,
        ...options
    });
}

async function connected(options: Partial<Configuration> = {}): Promise<OpenIDDriver>
{
    const driver = disconnected(options);

    await driver.connect();

    return driver;
}

async function loggedIn(): Promise<[OpenIDDriver, Session]>
{
    const driver = await connected();
    const { url, loginKey } = await driver.getLoginUrl(VALUES.ORIGIN);
    const session = await driver.login(VALUES.ORIGIN, identityServer.authorize(url), loginKey);

    return [driver, session];
}

export const DRIVERS = { disconnected, connected, loggedIn };
