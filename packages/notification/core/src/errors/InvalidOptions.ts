
import NotificationError from './NotificationError.js';

export default class InvalidOptions extends NotificationError
{
    constructor(key?: string)
    {
        super(key !== undefined ? `Invalid option: ${key}` : 'Invalid options');
    }
}
