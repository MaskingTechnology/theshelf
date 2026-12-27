
import type LogError from '../errors/LogError.js';

import type { LogLevel } from './constants.js';

export type Log = {
    timestamp: string;
    level: LogLevel;
    source: string;
    message: string;
};

export type ErrorHandler = (error: LogError) => void | Promise<void>;
