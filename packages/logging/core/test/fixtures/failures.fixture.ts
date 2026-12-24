
import { LogLevels } from '../../src/index.js';
import type { Driver, ErrorHandler, Log } from '../../src/index.js';

const driverError = new Error('Driver down');
const handlerError = new Error('Handler down');

const rejectingDriver: Driver = { log: () => Promise.reject(driverError) };
const throwingDriver: Driver = { log: () => { throw driverError; } };

const rejectingHandler: ErrorHandler = () => Promise.reject(handlerError);
const throwingHandler: ErrorHandler = () => { throw handlerError; };

const lostLog: Log = { timestamp: '2026-01-01T00:00:00.000Z', level: LogLevels.INFO, source: 'MyApp', message: 'Lost entry' };

export const FAILURES =
{
    SOURCE: 'MyApp',
    CHILD_SOURCE: 'Database',
    DRIVER_ERROR: driverError,
    DRIVERS: [['rejects', rejectingDriver], ['throws', throwingDriver]],
    HANDLERS: [['rejects', rejectingHandler], ['throws', throwingHandler]],
    LOST_LOG: lostLog
} as const;
