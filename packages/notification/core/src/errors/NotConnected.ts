
import NotificationError from './NotificationError.js';

export default class NotConnected extends NotificationError
{
    constructor()
    {
        super('Notification service not connected');
    }
}
