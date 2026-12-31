
import type { PushSubscription } from 'web-push';

import { InvalidSubscription } from '@theshelf/notification';

import validateEndpoint from './validateEndpoint.js';
import validateKeys from './validateKeys.js';

export default function validateSubscription(subscription: unknown, allowedHosts?: string[]): asserts subscription is PushSubscription
{
    if (typeof subscription !== 'object' || subscription === null)
    {
        throw new InvalidSubscription('not an object');
    }

    const { endpoint, keys } = subscription as Partial<Record<keyof PushSubscription, unknown>>;

    validateEndpoint(endpoint, allowedHosts);
    validateKeys(keys);
}
