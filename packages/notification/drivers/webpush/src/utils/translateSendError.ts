
import { WebPushError } from 'web-push';

import { NotificationNotSent, SubscriptionExpired } from '@theshelf/notification';
import type { NotificationError } from '@theshelf/notification';

// Push services differ in which of the two they return for a subscription that is no longer valid
const EXPIRED_STATUS_CODES = [404, 410];

export default function translateSendError(error: unknown): NotificationError
{
    if (error instanceof WebPushError && EXPIRED_STATUS_CODES.includes(error.statusCode))
    {
        return new SubscriptionExpired(error);
    }

    return new NotificationNotSent(error);
}
