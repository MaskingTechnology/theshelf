
import { describe, expect, it } from 'vitest';

import { InvalidOptions } from '@theshelf/notification';

import validateOptions from '../src/utils/validateOptions.js';

import { VALUES } from './fixtures/index.js';

describe('validateOptions', () =>
{
    it('should accept missing options', () =>
    {
        const validate = (): void => validateOptions(undefined);

        expect(validate).not.toThrow();
    });

    it('should accept empty options', () =>
    {
        const validate = (): void => validateOptions(VALUES.OPTIONS.EMPTY);

        expect(validate).not.toThrow();
    });

    it('should accept valid message options', () =>
    {
        const validOptions = (): void => validateOptions(VALUES.OPTIONS.VALID);
        const zeroTtl = (): void => validateOptions(VALUES.OPTIONS.ZERO_TTL);
        const maximumTopic = (): void => validateOptions(VALUES.OPTIONS.MAXIMUM_TOPIC);

        expect(validOptions).not.toThrow();
        expect(zeroTtl).not.toThrow();
        expect(maximumTopic).not.toThrow();
    });

    it('should reject options that are not an object', () =>
    {
        const validateNull = (): void => validateOptions(null);
        const validateString = (): void => validateOptions('options');

        expect(validateNull).toThrow(new InvalidOptions());
        expect(validateString).toThrow(new InvalidOptions());
    });

    it('should reject a TTL that is not a number of at least 0', () =>
    {
        const negative = (): void => validateOptions(VALUES.OPTIONS.NEGATIVE_TTL);
        const string = (): void => validateOptions(VALUES.OPTIONS.STRING_TTL);
        const infinite = (): void => validateOptions(VALUES.OPTIONS.INFINITE_TTL);

        expect(negative).toThrow(new InvalidOptions('TTL'));
        expect(string).toThrow(new InvalidOptions('TTL'));
        expect(infinite).toThrow(new InvalidOptions('TTL'));
    });

    it('should reject an unknown urgency', () =>
    {
        const validate = (): void => validateOptions(VALUES.OPTIONS.UNKNOWN_URGENCY);

        expect(validate).toThrow(new InvalidOptions('urgency'));
    });

    it('should reject a topic that is not base64url of at most 32 characters', () =>
    {
        const invalid = (): void => validateOptions(VALUES.OPTIONS.INVALID_TOPIC);
        const empty = (): void => validateOptions(VALUES.OPTIONS.EMPTY_TOPIC);
        const long = (): void => validateOptions(VALUES.OPTIONS.LONG_TOPIC);

        expect(invalid).toThrow(new InvalidOptions('topic'));
        expect(empty).toThrow(new InvalidOptions('topic'));
        expect(long).toThrow(new InvalidOptions('topic'));
    });

    it('should reject infrastructure, VAPID and legacy options', () =>
    {
        const timeout = (): void => validateOptions(VALUES.OPTIONS.TIMEOUT);
        const vapidDetails = (): void => validateOptions(VALUES.OPTIONS.VAPID_DETAILS);
        const gcmApiKey = (): void => validateOptions(VALUES.OPTIONS.GCM_API_KEY);
        const headers = (): void => validateOptions(VALUES.OPTIONS.HEADERS);

        expect(timeout).toThrow(new InvalidOptions('timeout'));
        expect(vapidDetails).toThrow(new InvalidOptions('vapidDetails'));
        expect(gcmApiKey).toThrow(new InvalidOptions('gcmAPIKey'));
        expect(headers).toThrow(new InvalidOptions('headers'));
    });
});
