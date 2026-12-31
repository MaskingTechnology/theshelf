
import { describe, expect, it } from 'vitest';

import isAllowedHost from '../src/utils/isAllowedHost.js';

import { VALUES } from './fixtures/index.js';

describe('isAllowedHost', () =>
{
    it('should allow any host without an allow list', () =>
    {
        const allowed = isAllowedHost(VALUES.HOSTS.INTERNAL);

        expect(allowed).toBe(true);
    });

    it('should allow no host with an empty allow list', () =>
    {
        const allowed = isAllowedHost(VALUES.HOSTS.SUBDOMAIN, VALUES.ALLOWED_HOSTS.EMPTY);

        expect(allowed).toBe(false);
    });

    it('should allow an exactly matching host', () =>
    {
        const allowed = isAllowedHost(VALUES.HOSTS.SUBDOMAIN, VALUES.ALLOWED_HOSTS.EXACT);

        expect(allowed).toBe(true);
    });

    it('should match allowed hosts case-insensitively', () =>
    {
        const allowed = isAllowedHost(VALUES.HOSTS.SUBDOMAIN, VALUES.ALLOWED_HOSTS.UPPERCASE);

        expect(allowed).toBe(true);
    });

    it('should not allow a subdomain of an exact entry', () =>
    {
        const allowed = isAllowedHost(VALUES.HOSTS.NESTED_SUBDOMAIN, VALUES.ALLOWED_HOSTS.EXACT);

        expect(allowed).toBe(false);
    });

    it('should not allow a host that is not listed', () =>
    {
        const allowed = isAllowedHost(VALUES.HOSTS.OTHER, VALUES.ALLOWED_HOSTS.EXACT);

        expect(allowed).toBe(false);
    });

    it('should allow subdomains of a wildcard entry', () =>
    {
        const subdomain = isAllowedHost(VALUES.HOSTS.SUBDOMAIN, VALUES.ALLOWED_HOSTS.WILDCARD);
        const nested = isAllowedHost(VALUES.HOSTS.NESTED_SUBDOMAIN, VALUES.ALLOWED_HOSTS.WILDCARD);

        expect(subdomain).toBe(true);
        expect(nested).toBe(true);
    });

    it('should not allow the domain of a wildcard entry itself', () =>
    {
        const allowed = isAllowedHost(VALUES.HOSTS.DOMAIN, VALUES.ALLOWED_HOSTS.WILDCARD);

        expect(allowed).toBe(false);
    });

    it('should not allow a host that only ends with the domain of a wildcard entry', () =>
    {
        const allowed = isAllowedHost(VALUES.HOSTS.LOOKALIKE, VALUES.ALLOWED_HOSTS.WILDCARD);

        expect(allowed).toBe(false);
    });
});
