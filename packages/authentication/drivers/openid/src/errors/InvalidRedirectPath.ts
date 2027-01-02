
import { AuthenticationError } from '@theshelf/authentication';

export default class InvalidRedirectPath extends AuthenticationError
{
    constructor(path: string)
    {
        super(`Redirect path must not have a query or fragment: ${path}`);
    }
}
