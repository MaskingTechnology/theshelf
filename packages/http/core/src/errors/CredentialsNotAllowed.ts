
import HttpError from './HttpError.js';

export default class CredentialsNotAllowed extends HttpError
{
    constructor()
    {
        super('Credentials not allowed in URL');
    }
}
