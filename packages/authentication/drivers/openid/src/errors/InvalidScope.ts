
import { AuthenticationError } from '@theshelf/authentication';

export default class InvalidScope extends AuthenticationError
{
    constructor(scope: string)
    {
        super(`Scope must contain openid: ${scope}`);
    }
}
