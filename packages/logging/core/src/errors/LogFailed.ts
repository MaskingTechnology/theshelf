
import type { Log } from '../definitions/types.js';

import LogError from './LogError.js';

export default class LogFailed extends LogError
{
    readonly #log: Log;

    constructor(log: Log, cause: unknown)
    {
        super('Logging failed', cause);

        this.#log = log;
    }

    get log() { return this.#log; }
}
