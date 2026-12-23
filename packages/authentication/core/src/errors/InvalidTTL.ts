
import AuthenticationError from './AuthenticationError.js';

export default class InvalidTTL extends AuthenticationError
{
    constructor()
    {
        super('TTL must be a positive number');
    }
}
