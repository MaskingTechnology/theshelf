
import type LogFailed from '../errors/LogFailed.js';

import type { LogLevel } from './constants.js';

export type Log = {
    readonly timestamp: string;
    readonly level: LogLevel;
    readonly source: string;
    readonly message: string;
};

export type ErrorHandler = (error: LogFailed) => void | Promise<void>;
