
import type { Log } from '../definitions/types.js';

export default class LogError extends Error
{
    readonly #log: Log;

    constructor(log: Log, cause: unknown)
    {
        super('Logging failed', { cause });

        this.name = this.constructor.name;
        this.#log = log;

        if (Error.captureStackTrace)
        {
            Error.captureStackTrace(this, this.constructor);
        }
    }

    get log() { return this.#log; }
}
