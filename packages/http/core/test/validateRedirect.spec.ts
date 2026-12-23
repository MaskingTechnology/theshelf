
import { describe, expect, it } from 'vitest';

import { RedirectModes, RequestFailed } from '../src/index.js';
import validateRedirect from '../src/utils/validateRedirect.js';

import { VALUES } from './fixtures/index.js';

describe('validateRedirect', () =>
{
    it.each([RedirectModes.FOLLOW, RedirectModes.MANUAL, undefined])('should accept %s', (redirect) =>
    {
        expect(() => { validateRedirect(redirect); }).not.toThrow();
    });

    it('should refuse another value', () =>
    {
        const execute = () => { validateRedirect(VALUES.INVALID_REDIRECT); };

        expect(execute).toThrow(new RequestFailed(undefined, { cause: VALUES.REDIRECT_ERROR }));
    });
});
