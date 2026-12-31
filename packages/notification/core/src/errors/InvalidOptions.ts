
import NotificationError from './NotificationError.js';

export default class InvalidOptions extends NotificationError
{
    constructor(reason?: string)
    {
        super(reason !== undefined ? `Invalid options: ${reason}` : 'Invalid options');
    }
}
