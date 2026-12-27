
import { LogLevels } from './definitions/constants.js';
import type { LogLevel } from './definitions/constants.js';
import type { Driver } from './definitions/interfaces.js';
import type { ErrorHandler, Log } from './definitions/types.js';

import LogError from './errors/LogError.js';

import ConsoleDriver from './drivers/Console.js';

import interpretValue from './utils/interpretValue.js';

const FALLBACK_DRIVER = new ConsoleDriver();

export default class Logger
{
    readonly #driver: Driver;
    readonly #source: string;
    readonly #handleError?: ErrorHandler;

    #logLevel: LogLevel = LogLevels.DEBUG;

    constructor(driver: Driver, source = 'Unknown', handleError?: ErrorHandler)
    {
        this.#driver = driver;
        this.#source = source;
        this.#handleError = handleError;
    }

    set logLevel(level: LogLevel)
    {
        this.#logLevel = level;
    }

    get logLevel(): LogLevel
    {
        return this.#logLevel;
    }

    for(source: string): Logger
    {
        const tracedSource = `${this.#source}.${source}`;

        const logger = new Logger(this.#driver, tracedSource, this.#handleError);
        logger.logLevel = this.#logLevel;

        return logger;
    }

    async log(log: Log): Promise<void>
    {
        // Logging must never break the application, while callers do not await or catch it.
        try
        {
            await this.#driver.log(log);
        }
        catch (error)
        {
            await this.#reportFailure(error, log);
        }
    }

    debug(...message: unknown[]): Promise<void>
    {
        if (this.#logLevel > LogLevels.DEBUG)
        {
            return Promise.resolve();
        }

        const log = this.#createLog(LogLevels.DEBUG, message);

        return this.log(log);
    }

    info(...message: unknown[]): Promise<void>
    {
        if (this.#logLevel > LogLevels.INFO)
        {
            return Promise.resolve();
        }

        const log = this.#createLog(LogLevels.INFO, message);

        return this.log(log);
    }

    warn(...message: unknown[]): Promise<void>
    {
        if (this.#logLevel > LogLevels.WARN)
        {
            return Promise.resolve();
        }

        const log = this.#createLog(LogLevels.WARN, message);

        return this.log(log);
    }

    error(...message: unknown[]): Promise<void>
    {
        if (this.#logLevel > LogLevels.ERROR)
        {
            return Promise.resolve();
        }

        const log = this.#createLog(LogLevels.ERROR, message);

        return this.log(log);
    }

    fatal(...message: unknown[]): Promise<void>
    {
        const log = this.#createLog(LogLevels.FATAL, message);

        return this.log(log);
    }

    async #reportFailure(error: unknown, log: Log): Promise<void>
    {
        if (this.#handleError === undefined)
        {
            return this.#writeFailure(error);
        }

        try
        {
            await this.#handleError(new LogError(log, error));
        }
        catch
        {
            await this.#writeFailure(error);
        }
    }

    async #writeFailure(error: unknown): Promise<void>
    {
        // The lost entry is left out, because it may contain data that does not belong on the console.
        const failure = this.#createLog(LogLevels.ERROR, ['Logging driver failed with error', error]);

        try
        {
            await FALLBACK_DRIVER.log(failure);
        }
        catch
        {
            // There is nothing left to report the failure to.
        }
    }

    #createLog(level: LogLevel, messages: unknown[]): Log
    {
        const timestamp = new Date().toISOString();
        const source = this.#source;
        const message = this.#createMessage(messages);

        return { timestamp, level, source, message };
    }

    #createMessage(messages: unknown[]): string
    {
        return messages.map(message => interpretValue(message)).join(' ');
    }
}
