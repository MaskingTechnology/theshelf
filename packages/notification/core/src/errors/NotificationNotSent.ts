
import NotificationError from './NotificationError.js';

export default class NotificationNotSent extends NotificationError
{
    constructor(cause?: unknown)
    {
        super('Notification not sent', { cause });
    }
}
