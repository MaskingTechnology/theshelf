
import NotificationError from './NotificationError.js';

export default class InvalidSubscription extends NotificationError
{
    constructor(field?: string)
    {
        super(field !== undefined ? `Invalid subscription: ${field}` : 'Invalid subscription');
    }
}
