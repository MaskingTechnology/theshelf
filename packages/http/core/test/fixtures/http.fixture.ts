
import Http from '../../src/index.js';

import { logger } from './logger.fixture.js';
import { memoryDriver } from './memory.fixture.js';

export const http = new Http(memoryDriver, logger);
