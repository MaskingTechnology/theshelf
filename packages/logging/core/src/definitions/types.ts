
import type LogFailed from '../errors/LogFailed.js';

import type { LogLevel } from './constants.js';

export type Log = {
    timestamp: string;
    level: LogLevel;
    source: string;
    message: string;
};

export type ErrorHandler = (error: LogFailed) => void | Promise<void>;
