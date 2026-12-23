
import RequestFailed from '../errors/RequestFailed.js';

export default function validateHeaders(headers?: Record<string, string>): void
{
    try
    {
        new Headers(headers);
    }
    catch (error)
    {
        throw new RequestFailed(undefined, { cause: error });
    }
}
