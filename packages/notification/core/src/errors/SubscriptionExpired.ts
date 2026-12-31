
import NotificationError from './NotificationError.js';

export default class SubscriptionExpired extends NotificationError
{
    constructor(cause?: unknown)
    {
        super('Subscription expired', { cause });
    }
}
