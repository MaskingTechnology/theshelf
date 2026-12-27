
import LogError from './LogError.js';

export default class InvalidLogLevel extends LogError
{
    constructor()
    {
        super('Invalid log level');
    }
}
