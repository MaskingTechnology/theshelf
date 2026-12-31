
import NotificationError from './NotificationError.js';

export default class InvalidSubscription extends NotificationError
{
    constructor(reason?: string)
    {
        super(reason !== undefined ? `Invalid subscription: ${reason}` : 'Invalid subscription');
    }
}
