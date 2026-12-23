
import AuthenticationError from './AuthenticationError.js';

export default class NotConnected extends AuthenticationError
{
    constructor()
    {
        super('Identity provider not connected');
    }
}
