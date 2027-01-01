
import NotificationError from './NotificationError.js';

export default class InvalidNotification extends NotificationError
{
    constructor(cause?: unknown)
    {
        super('Invalid notification', { cause });
    }
}
