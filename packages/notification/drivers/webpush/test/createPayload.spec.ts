
import { describe, expect, it } from 'vitest';

import { InvalidNotification } from '@theshelf/notification';

import createPayload from '../src/utils/createPayload.js';

import { VALUES } from './fixtures/index.js';

describe('createPayload', () =>
{
    it('should create a payload with the title and body', () =>
    {
        const payload = createPayload(VALUES.NOTIFICATIONS.BASIC);

        expect(payload).toBe(VALUES.PAYLOADS.BASIC);
    });

    it('should create a payload with the target url and data', () =>
    {
        const payload = createPayload(VALUES.NOTIFICATIONS.COMPLETE);

        expect(payload).toBe(VALUES.PAYLOADS.COMPLETE);
    });

    it('should leave out fields that are not part of a notification', () =>
    {
        const payload = createPayload(VALUES.NOTIFICATIONS.WITH_EXTRA_FIELD);

        expect(payload).toBe(VALUES.PAYLOADS.BASIC);
    });

    it('should NOT create a payload with data that cannot be serialized', () =>
    {
        const create = (): string => createPayload(VALUES.NOTIFICATIONS.WITH_BIGINT_DATA);

        expect(create).toThrow(InvalidNotification);
    });

    it('should keep the serialization error as the cause', () =>
    {
        const create = (): string => createPayload(VALUES.NOTIFICATIONS.WITH_BIGINT_DATA);

        expect(create).toThrow(expect.objectContaining({ cause: expect.any(TypeError) }));
    });
});
