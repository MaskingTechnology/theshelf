
import Logger, { MemoryDriver } from '../../src/index.js';

const driver = new MemoryDriver();
const logger = new Logger(driver);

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

export { logger, driver };
