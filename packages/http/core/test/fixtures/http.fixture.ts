
import Http from '../../src/index.js';

import { fetchDriver } from './fetch.fixture.js';
import { logger } from './logger.fixture.js';
import { memoryDriver } from './memory.fixture.js';

export const http = new Http(memoryDriver, logger);
export const fetchHttp = new Http(fetchDriver, logger);
