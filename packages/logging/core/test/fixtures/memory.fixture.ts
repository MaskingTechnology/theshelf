
import { LogLevels, MemoryDriver } from '../../src/index.js';
import type { Log } from '../../src/index.js';

const memoryDriver = new MemoryDriver();

const firstLog: Log = { timestamp: '2026-01-01T00:00:00.000Z', level: LogLevels.INFO, source: 'MyApp', message: 'First' };
const secondLog: Log = { timestamp: '2026-01-01T00:00:01.000Z', level: LogLevels.INFO, source: 'MyApp', message: 'Second' };

export const MEMORY_LOGS =
{
    FIRST: firstLog,
    SECOND: secondLog
} as const;

export { memoryDriver };
