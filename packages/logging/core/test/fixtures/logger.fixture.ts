
import Logger, { LogLevels, MemoryDriver } from '../../src/index.js';
import type { Log } from '../../src/index.js';

const driver = new MemoryDriver();
const logger = new Logger(driver);

const preparedLog: Log = { timestamp: '2026-01-01T00:00:00.000Z', level: LogLevels.DEBUG, source: 'Prepared', message: 'Prepared entry' };

export const SOURCES =
{
    DEFAULT: 'Unknown',
    APPLICATION: 'MyApp',
    FACADE: 'CacheStore',
    DRIVER: 'Memory',
    DEFAULT_FACADE: 'Unknown.CacheStore',
    APPLICATION_FACADE: 'MyApp.CacheStore',
    APPLICATION_DRIVER: 'MyApp.CacheStore.Memory'
} as const;

export const TIMESTAMP = '2026-01-02T03:04:05.006Z';

export { logger, driver, preparedLog };
