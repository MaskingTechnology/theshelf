
export default class AuthenticationError extends Error
{
    constructor(message?: string, cause?: unknown)
    {
        super(message, { cause });

        this.name = this.constructor.name;

        if (Error.captureStackTrace)
        {
            Error.captureStackTrace(this, this.constructor);
        }
    }
}
