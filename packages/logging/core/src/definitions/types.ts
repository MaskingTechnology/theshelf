
import type { LogLevel } from './constants.js';

export type Log = {
    timestamp: string;
    level: LogLevel;
    source: string;
    message: string;
};

export type ErrorHandler = (error: unknown, log: Log) => void | Promise<void>;
