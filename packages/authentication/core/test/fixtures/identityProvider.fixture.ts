
import IdentityProvider from '../../src/index.js';

import { DriverMock } from '../mocks/index.js';

import { logDriver, logger } from './logger.fixture.js';
import { VALUES } from './values.fixture.js';

const driver = new DriverMock(VALUES.LOGIN_REQUEST, VALUES.SESSIONS.FIRST, VALUES.SESSIONS.REFRESHED);
const identityProvider = new IdentityProvider(driver, logger);

function withConnection(): void
{
    driver.reset(true);
    logDriver.clear();
}

function withoutConnection(): void
{
    driver.reset(false);
    logDriver.clear();
}

function withDelayedConnection(): void
{
    withoutConnection();
    driver.delayConnect(VALUES.CONNECT_DELAY);
}

export { driver, identityProvider };

export const SEEDS = { withConnection, withoutConnection, withDelayedConnection };
