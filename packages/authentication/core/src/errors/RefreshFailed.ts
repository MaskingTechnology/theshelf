
import AuthenticationError from './AuthenticationError.js';

export default class RefreshFailed extends AuthenticationError
{
    constructor(reason: string, cause?: unknown)
    {
        super(`Refresh failed: ${reason}`, cause);
    }
}
