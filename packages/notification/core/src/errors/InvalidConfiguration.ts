
import NotificationError from './NotificationError.js';

export default class InvalidConfiguration extends NotificationError
{
    constructor(cause?: unknown)
    {
        super('Invalid configuration', { cause });
    }
}
