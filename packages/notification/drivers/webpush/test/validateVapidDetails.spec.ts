
import { describe, expect, it } from 'vitest';

import { InvalidConfiguration } from '@theshelf/notification';

import validateVapidDetails from '../src/utils/validateVapidDetails.js';

import { VALUES } from './fixtures/index.js';

describe('validateVapidDetails', () =>
{
    it('should accept valid VAPID details', () =>
    {
        const validate = (): void => validateVapidDetails(VALUES.VAPID_DETAILS.VALID);

        expect(validate).not.toThrow();
    });

    it('should reject a subject that is not an https: or mailto: URL', () =>
    {
        const validate = (): void => validateVapidDetails(VALUES.VAPID_DETAILS.INVALID_SUBJECT);

        expect(validate).toThrow(new InvalidConfiguration());
    });

    it('should reject an invalid public or private key', () =>
    {
        const publicKey = (): void => validateVapidDetails(VALUES.VAPID_DETAILS.INVALID_PUBLIC_KEY);
        const privateKey = (): void => validateVapidDetails(VALUES.VAPID_DETAILS.INVALID_PRIVATE_KEY);

        expect(publicKey).toThrow(new InvalidConfiguration());
        expect(privateKey).toThrow(new InvalidConfiguration());
    });

    it('should keep the original error as cause', () =>
    {
        const validate = (): void => validateVapidDetails(VALUES.VAPID_DETAILS.INVALID_SUBJECT);

        expect(validate).toThrow(expect.objectContaining({ cause: expect.any(Error) }));
    });
});
