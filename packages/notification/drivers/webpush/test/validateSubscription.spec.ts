
import { describe, expect, it } from 'vitest';

import { InvalidSubscription } from '@theshelf/notification';

import validateSubscription from '../src/utils/validateSubscription.js';

import { VALUES } from './fixtures/index.js';

describe('validateSubscription', () =>
{
    it('should accept a valid subscription', () =>
    {
        const validate = (): void => validateSubscription(VALUES.SUBSCRIPTIONS.VALID, VALUES.ALLOWED_HOSTS.WILDCARD);

        expect(validate).not.toThrow();
    });

    it('should reject a subscription that is not an object', () =>
    {
        const missing = (): void => validateSubscription(undefined);
        const nothing = (): void => validateSubscription(null);
        const text = (): void => validateSubscription(VALUES.ENDPOINTS.VALID);

        expect(missing).toThrow(new InvalidSubscription('not an object'));
        expect(nothing).toThrow(new InvalidSubscription('not an object'));
        expect(text).toThrow(new InvalidSubscription('not an object'));
    });

    it('should reject a subscription without an endpoint', () =>
    {
        const validate = (): void => validateSubscription(VALUES.SUBSCRIPTIONS.WITHOUT_ENDPOINT);

        expect(validate).toThrow(new InvalidSubscription('endpoint is not an https URL'));
    });

    it('should reject a subscription without keys', () =>
    {
        const validate = (): void => validateSubscription(VALUES.SUBSCRIPTIONS.WITHOUT_KEYS);

        expect(validate).toThrow(new InvalidSubscription('keys are missing'));
    });

    it('should pass the allow list on to the endpoint check', () =>
    {
        const validate = (): void => validateSubscription(VALUES.SUBSCRIPTIONS.VALID, VALUES.ALLOWED_HOSTS.EMPTY);

        expect(validate).toThrow(new InvalidSubscription('endpoint host is not allowed'));
    });
});
