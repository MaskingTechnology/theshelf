
import LoginFailed from './LoginFailed.js';

export default class LoginExpired extends LoginFailed
{
    constructor()
    {
        super('Login expired');
    }
}
