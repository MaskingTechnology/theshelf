
import { AuthenticationError } from '@theshelf/authentication';

export default class InvalidSigningSecret extends AuthenticationError
{
    constructor()
    {
        super('Signing secret must not be empty');
    }
}
