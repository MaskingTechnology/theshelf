
import Http from '../../src/index.js';

import { logger } from './logger.fixture.js';
import { mappedDriver } from './mapped.fixture.js';

export const http = new Http(mappedDriver, logger);
