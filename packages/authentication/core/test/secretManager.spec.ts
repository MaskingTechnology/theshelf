
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { InvalidTTL, SecretManager } from '../src/index.js';

import { VALUES } from './fixtures/index.js';

beforeEach(() =>
{
    vi.useFakeTimers();
});

afterEach(() =>
{
    vi.useRealTimers();
});

describe('SecretManager', () =>
{
    describe('configuration', () =>
    {
        it.each(VALUES.INVALID_TTLS)('should NOT accept %s as TTL', (ttl) =>
        {
            const create = () => new SecretManager(ttl);

            expect(create).toThrow(new InvalidTTL());
            expect(create).toThrow(InvalidTTL);
        });
    });

    describe('.get(key)', () =>
    {
        it('should give a secret only once', () =>
        {
            const secretManager = new SecretManager();
            secretManager.set(VALUES.KEYS.FIRST, VALUES.SECRET);

            const first = secretManager.get(VALUES.KEYS.FIRST);
            const second = secretManager.get(VALUES.KEYS.FIRST);

            expect(first).toEqual(VALUES.SECRET);
            expect(second).toBeUndefined();
        });

        it('should NOT give a secret for an unknown key', () =>
        {
            const secretManager = new SecretManager();
            secretManager.set(VALUES.KEYS.FIRST, VALUES.SECRET);

            const secret = secretManager.get(VALUES.KEYS.UNKNOWN);

            expect(secret).toBeUndefined();
        });

        it('should give a secret until its TTL has passed', () =>
        {
            const secretManager = new SecretManager(VALUES.TTLS.POSITIVE);
            secretManager.set(VALUES.KEYS.FIRST, VALUES.SECRET);

            vi.advanceTimersByTime(VALUES.TTLS.POSITIVE);

            expect(secretManager.get(VALUES.KEYS.FIRST)).toEqual(VALUES.SECRET);
        });

        it('should NOT give a secret beyond its TTL', () =>
        {
            const secretManager = new SecretManager(VALUES.TTLS.POSITIVE);
            secretManager.set(VALUES.KEYS.FIRST, VALUES.SECRET);

            vi.advanceTimersByTime(VALUES.TTLS.POSITIVE + 1);

            expect(secretManager.get(VALUES.KEYS.FIRST)).toBeUndefined();
        });

        it('should give a secret until the default TTL has passed', () =>
        {
            const secretManager = new SecretManager();
            secretManager.set(VALUES.KEYS.FIRST, VALUES.SECRET);

            vi.advanceTimersByTime(VALUES.TTLS.DEFAULT);

            expect(secretManager.get(VALUES.KEYS.FIRST)).toEqual(VALUES.SECRET);
        });

        it('should NOT give a secret beyond the default TTL', () =>
        {
            const secretManager = new SecretManager();
            secretManager.set(VALUES.KEYS.FIRST, VALUES.SECRET);

            vi.advanceTimersByTime(VALUES.TTLS.DEFAULT + 1);

            expect(secretManager.get(VALUES.KEYS.FIRST)).toBeUndefined();
        });
    });

    describe('cleanup', () =>
    {
        it('should run a single timer until stopped', () =>
        {
            const secretManager = new SecretManager();

            secretManager.start();
            secretManager.start();

            expect(vi.getTimerCount()).toBe(1);

            secretManager.stop();

            expect(vi.getTimerCount()).toBe(0);
        });

        it('should delete expired secrets periodically', () =>
        {
            const secretManager = new SecretManager(VALUES.TTLS.POSITIVE);
            secretManager.start();
            secretManager.set(VALUES.KEYS.FIRST, VALUES.SECRET);

            vi.advanceTimersByTime(VALUES.CLEANUP_INTERVAL - 1);

            expect(secretManager.size).toBe(1);

            vi.advanceTimersByTime(1);

            expect(secretManager.size).toBe(0);
        });

        it('should NOT delete valid secrets periodically', () =>
        {
            const secretManager = new SecretManager(VALUES.TTLS.DEFAULT);
            secretManager.start();
            secretManager.set(VALUES.KEYS.FIRST, VALUES.SECRET);

            vi.advanceTimersByTime(VALUES.CLEANUP_INTERVAL);

            expect(secretManager.size).toBe(1);
            expect(secretManager.get(VALUES.KEYS.FIRST)).toEqual(VALUES.SECRET);
        });

        it('should delete all secrets when stopped', () =>
        {
            const secretManager = new SecretManager();
            secretManager.start();
            secretManager.set(VALUES.KEYS.FIRST, VALUES.SECRET);

            secretManager.stop();

            expect(secretManager.get(VALUES.KEYS.FIRST)).toBeUndefined();
        });

        it('should delete all secrets when stopped without being started', () =>
        {
            const secretManager = new SecretManager();
            secretManager.set(VALUES.KEYS.FIRST, VALUES.SECRET);

            secretManager.stop();

            expect(secretManager.get(VALUES.KEYS.FIRST)).toBeUndefined();
        });
    });
});
