
import { describe, expect, it } from 'vitest';

import { AuthenticationError } from '../src/index.js';

import { VALUES } from './fixtures/index.js';

describe('AuthenticationError', () =>
{
    describe('cause', () =>
    {
        it('should keep the cause', () =>
        {
            const error = new AuthenticationError(VALUES.ERROR_MESSAGE, VALUES.ERROR_CAUSE);

            expect(error.message).toBe(VALUES.ERROR_MESSAGE);
            expect(error.cause).toBe(VALUES.ERROR_CAUSE);
        });

        it('should NOT have a cause property without a cause', () =>
        {
            const error = new AuthenticationError(VALUES.ERROR_MESSAGE);

            expect(Object.hasOwn(error, 'cause')).toBe(false);
        });
    });
});
