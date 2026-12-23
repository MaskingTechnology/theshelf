
import AuthenticationError from './AuthenticationError.js';

export default class LoginFailed extends AuthenticationError
{
    constructor(reason: string, cause?: unknown)
    {
        super(`Login failed: ${reason}`, cause);
    }
}
