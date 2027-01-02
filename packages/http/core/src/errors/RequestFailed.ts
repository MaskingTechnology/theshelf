
import HttpError from './HttpError.js';

export default class RequestFailed extends HttpError
{
    readonly #code?: string;

    constructor(code?: string, cause?: unknown)
    {
        // The message of the cause is left out, because it can contain header values and errors are logged.
        super(code === undefined ? 'Request failed' : `Request failed: ${code}`, cause);

        this.#code = code;
    }

    get code() { return this.#code; }
}
