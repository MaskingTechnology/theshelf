
import { describe, expect, it } from 'vitest';

import { InvalidSubscription } from '@theshelf/notification';

import validateKeys from '../src/utils/validateKeys.js';

import { VALUES } from './fixtures/index.js';

describe('validateKeys', () =>
{
    it('should accept filled keys', () =>
    {
        const validate = (): void => validateKeys(VALUES.KEYS.VALID);

        expect(validate).not.toThrow();
    });

    it('should reject missing keys', () =>
    {
        const validate = (): void => validateKeys(undefined);

        expect(validate).toThrow(new InvalidSubscription('keys are missing'));
    });

    it('should reject keys without p256dh or auth', () =>
    {
        const withoutP256dh = (): void => validateKeys(VALUES.KEYS.WITHOUT_P256DH);
        const withoutAuth = (): void => validateKeys(VALUES.KEYS.WITHOUT_AUTH);

        expect(withoutP256dh).toThrow(new InvalidSubscription('keys are missing'));
        expect(withoutAuth).toThrow(new InvalidSubscription('keys are missing'));
    });

    it('should reject an empty p256dh or auth', () =>
    {
        const emptyP256dh = (): void => validateKeys(VALUES.KEYS.EMPTY_P256DH);
        const emptyAuth = (): void => validateKeys(VALUES.KEYS.EMPTY_AUTH);

        expect(emptyP256dh).toThrow(new InvalidSubscription('keys are missing'));
        expect(emptyAuth).toThrow(new InvalidSubscription('keys are missing'));
    });
});
