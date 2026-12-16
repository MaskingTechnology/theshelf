
import { beforeEach, describe, expect, it } from 'vitest';

import { LogLevels } from '@theshelf/logging';

import { LoginFailed, NotConnected, RefreshFailed } from '../src/index.js';

import { driver, identityProvider, logDriver, SEEDS, VALUES } from './fixtures/index.js';

beforeEach(() =>
{
    SEEDS.withConnection();
});

describe('IdentityProvider', () =>
{
    describe('.connect()', () =>
    {
        it('should connect the driver', async () =>
        {
            SEEDS.withoutConnection();

            await identityProvider.connect();

            expect(identityProvider.connected).toBe(true);
        });

        it('should do nothing when already connected', async () =>
        {
            await identityProvider.connect();

            expect(driver.calls).toHaveLength(0);
        });

        it('should rethrow driver errors', async () =>
        {
            SEEDS.withoutConnection();

            const error = new Error('Connect failure');
            driver.fail(error);

            const promise = identityProvider.connect();

            await expect(promise).rejects.toBe(error);
            expect(identityProvider.connected).toBe(false);
        });
    });

    describe('.disconnect()', () =>
    {
        it('should disconnect the driver', async () =>
        {
            await identityProvider.disconnect();

            expect(identityProvider.connected).toBe(false);
        });

        it('should do nothing when already disconnected', async () =>
        {
            SEEDS.withoutConnection();

            await identityProvider.disconnect();

            expect(driver.calls).toHaveLength(0);
        });

        it('should rethrow driver errors', async () =>
        {
            const error = new Error('Disconnect failure');
            driver.fail(error);

            const promise = identityProvider.disconnect();

            await expect(promise).rejects.toBe(error);
        });
    });

    describe('.getLoginUrl(origin)', () =>
    {
        it('should give the login URL for the origin', async () =>
        {
            const loginUrl = await identityProvider.getLoginUrl(VALUES.ORIGIN);

            expect(loginUrl).toBe(VALUES.LOGIN_URL);
            expect(driver.calls).toEqual([{ name: 'getLoginUrl', args: [VALUES.ORIGIN] }]);
        });

        it('should rethrow driver errors', async () =>
        {
            const error = new Error('Login URL failure');
            driver.fail(error);

            const promise = identityProvider.getLoginUrl(VALUES.ORIGIN);

            await expect(promise).rejects.toBe(error);
        });
    });

    describe('.login(origin, data)', () =>
    {
        it('should give a session for the login data', async () =>
        {
            const session = await identityProvider.login(VALUES.ORIGIN, VALUES.LOGIN_DATA);

            expect(session).toEqual(VALUES.SESSIONS.FIRST);
            expect(driver.calls).toEqual([{ name: 'login', args: [VALUES.ORIGIN, VALUES.LOGIN_DATA] }]);
        });

        it('should rethrow driver errors', async () =>
        {
            const error = new LoginFailed('Login failure');
            driver.fail(error);

            const promise = identityProvider.login(VALUES.ORIGIN, VALUES.LOGIN_DATA);

            await expect(promise).rejects.toBe(error);
        });
    });

    describe('.refresh(session)', () =>
    {
        it('should give the refreshed session', async () =>
        {
            const session = await identityProvider.refresh(VALUES.SESSIONS.FIRST);

            expect(session).toEqual(VALUES.SESSIONS.REFRESHED);
            expect(driver.calls).toEqual([{ name: 'refresh', args: [VALUES.SESSIONS.FIRST] }]);
        });

        it('should rethrow driver errors', async () =>
        {
            const error = new RefreshFailed('Refresh failure');
            driver.fail(error);

            const promise = identityProvider.refresh(VALUES.SESSIONS.FIRST);

            await expect(promise).rejects.toBe(error);
        });
    });

    describe('.logout(session)', () =>
    {
        it('should log out the session', async () =>
        {
            await identityProvider.logout(VALUES.SESSIONS.FIRST);

            expect(driver.calls).toEqual([{ name: 'logout', args: [VALUES.SESSIONS.FIRST] }]);
        });

        it('should rethrow driver errors', async () =>
        {
            const error = new Error('Logout failure');
            driver.fail(error);

            const promise = identityProvider.logout(VALUES.SESSIONS.FIRST);

            await expect(promise).rejects.toBe(error);
        });
    });

    describe('availability', () =>
    {
        it('should NOT perform operations without a connection', async () =>
        {
            SEEDS.withoutConnection();

            const loginUrlPromise = identityProvider.getLoginUrl(VALUES.ORIGIN);
            const loginPromise = identityProvider.login(VALUES.ORIGIN, VALUES.LOGIN_DATA);
            const refreshPromise = identityProvider.refresh(VALUES.SESSIONS.FIRST);
            const logoutPromise = identityProvider.logout(VALUES.SESSIONS.FIRST);

            await Promise.all([
                expect(loginUrlPromise).rejects.toStrictEqual(new NotConnected()),
                expect(loginPromise).rejects.toStrictEqual(new NotConnected()),
                expect(refreshPromise).rejects.toStrictEqual(new NotConnected()),
                expect(logoutPromise).rejects.toStrictEqual(new NotConnected())
            ]);

            expect(driver.calls).toHaveLength(0);
        });
    });

    describe('logging', () =>
    {
        it('should NOT log login data or tokens', async () =>
        {
            await identityProvider.login(VALUES.ORIGIN, VALUES.LOGIN_DATA);
            await identityProvider.refresh(VALUES.SESSIONS.FIRST);
            await identityProvider.logout(VALUES.SESSIONS.FIRST);

            driver.fail(new Error('Driver failure'));

            await Promise.allSettled([
                identityProvider.login(VALUES.ORIGIN, VALUES.LOGIN_DATA),
                identityProvider.refresh(VALUES.SESSIONS.FIRST),
                identityProvider.logout(VALUES.SESSIONS.FIRST)
            ]);

            const errors = logDriver.logs.filter(log => log.level === LogLevels.ERROR);
            const messages = logDriver.logs.map(log => log.message).join('\n');

            expect(errors).toHaveLength(3);
            expect(messages).not.toMatch(VALUES.SECRET_PATTERN);
        });
    });
});
