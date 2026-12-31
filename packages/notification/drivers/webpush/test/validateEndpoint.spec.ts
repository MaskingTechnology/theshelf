
import { describe, expect, it } from 'vitest';

import { InvalidSubscription } from '@theshelf/notification';

import validateEndpoint from '../src/utils/validateEndpoint.js';

import { VALUES } from './fixtures/index.js';

describe('validateEndpoint', () =>
{
    it('should accept an https URL without an allow list', () =>
    {
        const validate = (): void => validateEndpoint(VALUES.ENDPOINTS.INTERNAL);

        expect(validate).not.toThrow();
    });

    it('should reject a missing endpoint', () =>
    {
        const validate = (): void => validateEndpoint(undefined);

        expect(validate).toThrow(new InvalidSubscription('endpoint is not an https URL'));
    });

    it('should reject an http URL', () =>
    {
        const validate = (): void => validateEndpoint(VALUES.ENDPOINTS.HTTP);

        expect(validate).toThrow(new InvalidSubscription('endpoint is not an https URL'));
    });

    it('should reject an unparsable URL', () =>
    {
        const validate = (): void => validateEndpoint(VALUES.ENDPOINTS.UNPARSABLE);

        expect(validate).toThrow(new InvalidSubscription('endpoint is not an https URL'));
    });

    it('should accept a host in the allow list', () =>
    {
        const validate = (): void => validateEndpoint(VALUES.ENDPOINTS.VALID, VALUES.ALLOWED_HOSTS.WILDCARD);

        expect(validate).not.toThrow();
    });

    it('should reject a host that is not in the allow list', () =>
    {
        const validate = (): void => validateEndpoint(VALUES.ENDPOINTS.INTERNAL, VALUES.ALLOWED_HOSTS.WILDCARD);

        expect(validate).toThrow(new InvalidSubscription('endpoint host is not allowed'));
    });
});
