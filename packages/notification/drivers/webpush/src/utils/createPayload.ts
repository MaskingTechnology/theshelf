
import { InvalidNotification } from '@theshelf/notification';
import type { Notification } from '@theshelf/notification';

export default function createPayload(notification: Notification<unknown>): string
{
    // Only the known fields are sent, so extra properties never end up in the payload.
    const { title, body, targetUrl, data } = notification;

    try
    {
        return JSON.stringify({ title, body, targetUrl, data });
    }
    catch (error)
    {
        // JSON.stringify throws on a BigInt or a circular structure in the data.
        throw new InvalidNotification(error);
    }
}
