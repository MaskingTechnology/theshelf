
import { describe, expect, it } from 'vitest';

import { NotificationNotSent, SubscriptionExpired } from '@theshelf/notification';

import translateSendError from '../src/utils/translateSendError.js';

import { VALUES } from './fixtures/index.js';

describe('translateSendError', () =>
{
    it('should translate a not found response to an expired subscription', () =>
    {
        const error = translateSendError(VALUES.ERRORS.NOT_FOUND);

        expect(error).toStrictEqual(new SubscriptionExpired(VALUES.ERRORS.NOT_FOUND));
    });

    it('should translate a gone response to an expired subscription', () =>
    {
        const error = translateSendError(VALUES.ERRORS.GONE);

        expect(error).toStrictEqual(new SubscriptionExpired(VALUES.ERRORS.GONE));
    });

    it('should translate another response to a notification not sent', () =>
    {
        const error = translateSendError(VALUES.ERRORS.SERVER_ERROR);

        expect(error).toStrictEqual(new NotificationNotSent(VALUES.ERRORS.SERVER_ERROR));
    });

    it('should translate a failure without a response to a notification not sent', () =>
    {
        const error = translateSendError(VALUES.ERRORS.TIMEOUT);

        expect(error).toStrictEqual(new NotificationNotSent(VALUES.ERRORS.TIMEOUT));
    });

    it('should keep the original error as the cause', () =>
    {
        const expired = translateSendError(VALUES.ERRORS.GONE);
        const notSent = translateSendError(VALUES.ERRORS.TIMEOUT);

        expect(expired.cause).toBe(VALUES.ERRORS.GONE);
        expect(notSent.cause).toBe(VALUES.ERRORS.TIMEOUT);
    });
});
