
import { InvalidSubscription } from '@theshelf/notification';

export default function validateKeys(keys: unknown): void
{
    if (typeof keys !== 'object' || keys === null)
    {
        throw new InvalidSubscription('keys are missing');
    }

    const { p256dh, auth } = keys as Partial<Record<'p256dh' | 'auth', unknown>>;

    if (typeof p256dh !== 'string' || p256dh === '' || typeof auth !== 'string' || auth === '')
    {
        throw new InvalidSubscription('keys are missing');
    }
}
