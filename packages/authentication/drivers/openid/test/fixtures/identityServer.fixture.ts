
import { IdentityServerMock } from '../mocks/index.js';

import { VALUES } from './values.fixture.js';

export const identityServer = new IdentityServerMock(VALUES.CLIENT, VALUES.USER_INFO, VALUES.TOKEN_LIFETIME);
