
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Identity } from '@theshelf/authentication';
import { AuthenticationError, InvalidTTL, LoginExpired, LoginFailed, NotConnected, RefreshFailed } from '@theshelf/authentication';

import { InvalidRedirectPath, InvalidScope, InvalidSigningSecret } from '../src/index.js';

import { DRIVERS, identityServer, VALUES } from './fixtures/index.js';

beforeAll(async () =>
{
    await identityServer.start();
});

afterAll(async () =>
{
    await identityServer.stop();
});

beforeEach(() =>
{
    identityServer.reset();
});

afterEach(() =>
{
    vi.useRealTimers();
});

describe('OpenID', () =>
{
    describe('configuration', () =>
    {
        it.each(VALUES.INVALID_REDIRECT_PATHS)('should NOT accept redirect path %s', (redirectPath) =>
        {
            const create = () => DRIVERS.disconnected({ redirectPath });

            expect(create).toThrow(new InvalidRedirectPath(redirectPath));
            expect(create).toThrow(InvalidRedirectPath);
            expect(create).toThrow(AuthenticationError);
        });

        it.each(VALUES.INVALID_SCOPES)('should NOT accept scope "%s"', (scope) =>
        {
            const create = () => DRIVERS.disconnected({ scope });

            expect(create).toThrow(new InvalidScope(scope));
            expect(create).toThrow(InvalidScope);
            expect(create).toThrow(AuthenticationError);
        });

        it('should NOT accept an empty signing secret', () =>
        {
            const create = () => DRIVERS.disconnected({ signingSecret: VALUES.SIGNING_SECRETS.EMPTY });

            expect(create).toThrow(new InvalidSigningSecret());
            expect(create).toThrow(InvalidSigningSecret);
            expect(create).toThrow(AuthenticationError);
        });

        it('should NOT accept an invalid TTL', () =>
        {
            const create = () => DRIVERS.disconnected({ ttl: VALUES.TTLS.INVALID });

            expect(create).toThrow(new InvalidTTL());
            expect(create).toThrow(InvalidTTL);
        });
    });

    describe('connection', () =>
    {
        it('should connect and disconnect', async () =>
        {
            const driver = DRIVERS.disconnected();

            expect(driver.connected).toBe(false);

            await driver.connect();

            expect(driver.connected).toBe(true);

            await driver.disconnect();

            expect(driver.connected).toBe(false);
        });

        it('should NOT connect to an insecure issuer by default', async () =>
        {
            const driver = DRIVERS.disconnected({ allowInsecureRequests: false });

            const promise = driver.connect();

            await expect(promise).rejects.toThrow('only requests to HTTPS are allowed');
            expect(driver.connected).toBe(false);
        });

        it('should NOT perform operations without a connection', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();
            await driver.disconnect();

            const error = new NotConnected();

            await expect(driver.getLoginUrl(VALUES.ORIGIN)).rejects.toStrictEqual(error);
            await expect(driver.login(VALUES.ORIGIN, {}, undefined)).rejects.toStrictEqual(error);
            await expect(driver.refresh(session)).rejects.toStrictEqual(error);
            await expect(driver.logout(session)).rejects.toStrictEqual(error);
        });
    });

    describe('.getLoginUrl(origin)', () =>
    {
        it('should push the login request to the identity provider', async () =>
        {
            const driver = await DRIVERS.connected();

            const { url } = await driver.getLoginUrl(VALUES.ORIGIN);
            const request = identityServer.getLoginRequest(url);

            expect(url.startsWith(`${identityServer.issuer}/authorize?`)).toBe(true);
            expect(request).toMatchObject({
                redirect_uri: VALUES.REDIRECT_URL,
                scope: VALUES.SCOPE,
                response_type: 'code',
                response_mode: 'form_post',
                code_challenge_method: 'S256'
            });
        });

        it('should put the login request in the URL when the identity provider does not support pushing', async () =>
        {
            identityServer.disablePushedRequests();

            const driver = await DRIVERS.connected();

            const { url } = await driver.getLoginUrl(VALUES.ORIGIN);
            const request = identityServer.getLoginRequest(url);

            expect(url.startsWith(`${identityServer.issuer}/authorize?`)).toBe(true);
            expect(request).toEqual({
                client_id: VALUES.CLIENT.id,
                redirect_uri: VALUES.REDIRECT_URL,
                scope: VALUES.SCOPE,
                response_type: 'code',
                response_mode: 'form_post',
                code_challenge: expect.any(String),
                code_challenge_method: 'S256',
                state: expect.any(String),
                nonce: expect.any(String)
            });
        });

        it('should use the configured response mode', async () =>
        {
            const driver = await DRIVERS.connected({ responseMode: 'query' });

            const { url } = await driver.getLoginUrl(VALUES.ORIGIN);
            const request = identityServer.getLoginRequest(url);

            expect(request.response_mode).toBe('query');
        });

        it('should use the configured scope', async () =>
        {
            const driver = await DRIVERS.connected({ scope: VALUES.OFFLINE_SCOPE });

            const { url } = await driver.getLoginUrl(VALUES.ORIGIN);
            const request = identityServer.getLoginRequest(url);

            expect(request.scope).toBe(VALUES.OFFLINE_SCOPE);
        });

        it('should use unique secrets per login', async () =>
        {
            const driver = await DRIVERS.connected();

            const first = identityServer.getLoginRequest((await driver.getLoginUrl(VALUES.ORIGIN)).url);
            const second = identityServer.getLoginRequest((await driver.getLoginUrl(VALUES.ORIGIN)).url);

            expect(first.state).not.toBe(second.state);
            expect(first.nonce).not.toBe(second.nonce);
            expect(first.code_challenge).not.toBe(second.code_challenge);
        });

        it('should report a rejected login request', async () =>
        {
            const driver = await DRIVERS.connected({ clientSecret: VALUES.UNKNOWN_CLIENT_SECRET });

            const promise = driver.getLoginUrl(VALUES.ORIGIN);

            await expect(promise).rejects.toStrictEqual(new LoginFailed('invalid_client', expect.objectContaining({ error: 'invalid_client' })));
        });

        it('should NOT give a login URL when disconnected in the meantime', async () =>
        {
            const driver = await DRIVERS.connected();
            identityServer.interruptPushedRequests(() => driver.disconnect());

            const promise = driver.getLoginUrl(VALUES.ORIGIN);

            await expect(promise).rejects.toStrictEqual(new NotConnected());
        });

        it('should give a usable login URL when reconnected in the meantime', async () =>
        {
            const driver = await DRIVERS.connected();
            identityServer.interruptPushedRequests(async () =>
            {
                await driver.disconnect();
                await driver.connect();
            });

            const { url, loginKey } = await driver.getLoginUrl(VALUES.ORIGIN);
            const session = await driver.login(VALUES.ORIGIN, identityServer.authorize(url), loginKey);

            expect(session.identity).toEqual(VALUES.IDENTITY);
        });
    });

    describe('.login(origin, data, loginKey)', () =>
    {
        it('should create a session', async () =>
        {
            const before = Date.now();

            const [, session] = await DRIVERS.loggedIn();

            expect(session).toEqual({
                id: expect.any(String),
                identity: VALUES.IDENTITY,
                accessToken: expect.any(String),
                refreshToken: expect.any(String),
                expires: expect.any(Date)
            });

            // The expiration has a precision of seconds

            const lifetime = session.expires.getTime() - before;

            expect(lifetime).toBeGreaterThan((VALUES.TOKEN_LIFETIME - 1) * 1_000);
            expect(lifetime).toBeLessThan((VALUES.TOKEN_LIFETIME + 60) * 1_000);
        });

        it('should expire with the access token when the ID token has another lifetime', async () =>
        {
            identityServer.overrideIdTokenLifetime(VALUES.ID_TOKEN_LIFETIME);

            const before = Date.now();
            const [, session] = await DRIVERS.loggedIn();
            const lifetime = session.expires.getTime() - before;

            // The expiration has a precision of seconds

            expect(lifetime).toBeGreaterThan((VALUES.TOKEN_LIFETIME - 2) * 1_000);
            expect(lifetime).toBeLessThan((VALUES.TOKEN_LIFETIME + 60) * 1_000);
        });

        it('should expire with the ID token when the access token lifetime is not provided', async () =>
        {
            identityServer.overrideIdTokenLifetime(VALUES.ID_TOKEN_LIFETIME);
            identityServer.withholdExpiration();

            const before = Date.now();
            const [, session] = await DRIVERS.loggedIn();
            const lifetime = session.expires.getTime() - before;

            // The expiration has a precision of seconds

            expect(lifetime).toBeGreaterThan((VALUES.ID_TOKEN_LIFETIME - 2) * 1_000);
            expect(lifetime).toBeLessThan((VALUES.ID_TOKEN_LIFETIME + 60) * 1_000);
        });

        it('should create a session when the identity provider does not support pushed login requests', async () =>
        {
            identityServer.disablePushedRequests();

            const [, session] = await DRIVERS.loggedIn();

            expect(session.identity).toEqual(VALUES.IDENTITY);
        });

        it('should create a session without a refresh token when not provided', async () =>
        {
            identityServer.withholdRefreshTokens();

            const [, session] = await DRIVERS.loggedIn();

            expect(session.refreshToken).toBeUndefined();
        });

        it('should create a session when the identity provider leaves out the optional claims', async () =>
        {
            identityServer.overrideUserInfo(VALUES.MISSING_CLAIMS);

            const [, session] = await DRIVERS.loggedIn();

            expect(session.identity).toStrictEqual(VALUES.IDENTITY_WITHOUT_CLAIMS);
        });

        it.each(VALUES.EMAIL_VERIFICATIONS)('should convert email verification claim %j to %j', async (claim, expected) =>
        {
            identityServer.overrideUserInfo({ email_verified: claim });

            const [, session] = await DRIVERS.loggedIn();

            expect(session.identity.email_verified).toBe(expected);
        });

        it('should NOT accept a missing or malformed state', async () =>
        {
            const driver = await DRIVERS.connected();
            const { url, loginKey } = await driver.getLoginUrl(VALUES.ORIGIN);
            const { code } = identityServer.authorize(url);

            const missing = driver.login(VALUES.ORIGIN, { code }, loginKey);
            const malformed = driver.login(VALUES.ORIGIN, { code, state: 'malformed' }, loginKey);

            await Promise.all([
                expect(missing).rejects.toStrictEqual(new LoginFailed('invalid state')),
                expect(malformed).rejects.toStrictEqual(new LoginFailed('invalid state'))
            ]);
        });

        it('should NOT accept a state with another signature', async () =>
        {
            const driver = await DRIVERS.connected();
            const otherDriver = await DRIVERS.connected({ signingSecret: VALUES.SIGNING_SECRETS.OTHER });
            const { url, loginKey } = await otherDriver.getLoginUrl(VALUES.ORIGIN);
            const data = identityServer.authorize(url);

            const promise = driver.login(VALUES.ORIGIN, data, loginKey);

            await expect(promise).rejects.toStrictEqual(new LoginFailed('invalid state'));
        });

        it('should NOT accept a state with a truncated signature', async () =>
        {
            const driver = await DRIVERS.connected();
            const { url, loginKey } = await driver.getLoginUrl(VALUES.ORIGIN);
            const { code, state } = identityServer.authorize(url);
            const [value] = state.split('.');

            const promise = driver.login(VALUES.ORIGIN, { code, state: `${value}.` }, loginKey);

            await expect(promise).rejects.toStrictEqual(new LoginFailed('invalid state'));
        });

        it('should NOT accept a login of another process', async () =>
        {
            const driver = await DRIVERS.connected();
            const otherDriver = await DRIVERS.connected();
            const { url, loginKey } = await otherDriver.getLoginUrl(VALUES.ORIGIN);
            const data = identityServer.authorize(url);

            const promise = driver.login(VALUES.ORIGIN, data, loginKey);

            await expect(promise).rejects.toStrictEqual(new LoginExpired());
        });

        it('should NOT accept the same login twice', async () =>
        {
            const driver = await DRIVERS.connected();
            const { url, loginKey } = await driver.getLoginUrl(VALUES.ORIGIN);
            const data = identityServer.authorize(url);
            await driver.login(VALUES.ORIGIN, data, loginKey);

            const promise = driver.login(VALUES.ORIGIN, data, loginKey);

            await expect(promise).rejects.toStrictEqual(new LoginExpired());
        });

        it('should NOT accept a login beyond the configured TTL', async () =>
        {
            // Only the date, because the requests to the identity server need real timers
            vi.useFakeTimers({ toFake: ['Date'] });

            const driver = await DRIVERS.connected({ ttl: VALUES.TTLS.POSITIVE });
            const { url, loginKey } = await driver.getLoginUrl(VALUES.ORIGIN);
            const data = identityServer.authorize(url);

            vi.advanceTimersByTime(VALUES.TTLS.POSITIVE + 1);

            const promise = driver.login(VALUES.ORIGIN, data, loginKey);

            await expect(promise).rejects.toStrictEqual(new LoginExpired());
        });

        it('should report an expired login as a failed login', async () =>
        {
            // Only the date, because the requests to the identity server need real timers
            vi.useFakeTimers({ toFake: ['Date'] });

            const driver = await DRIVERS.connected({ ttl: VALUES.TTLS.POSITIVE });
            const { url, loginKey } = await driver.getLoginUrl(VALUES.ORIGIN);
            const data = identityServer.authorize(url);

            vi.advanceTimersByTime(VALUES.TTLS.POSITIVE + 1);

            const promise = driver.login(VALUES.ORIGIN, data, loginKey);

            await expect(promise).rejects.toBeInstanceOf(LoginFailed);
        });

        it('should NOT accept a login without a login key', async () =>
        {
            const driver = await DRIVERS.connected();
            const { url } = await driver.getLoginUrl(VALUES.ORIGIN);
            const data = identityServer.authorize(url);

            const promise = driver.login(VALUES.ORIGIN, data, undefined);

            await expect(promise).rejects.toStrictEqual(new LoginFailed('invalid login key'));
        });

        it('should NOT accept a login with an unknown login key', async () =>
        {
            const driver = await DRIVERS.connected();
            const { url } = await driver.getLoginUrl(VALUES.ORIGIN);
            const data = identityServer.authorize(url);

            const promise = driver.login(VALUES.ORIGIN, data, VALUES.UNKNOWN_LOGIN_KEY);

            await expect(promise).rejects.toStrictEqual(new LoginFailed('invalid login key'));
        });

        it('should NOT accept a login with the login key of another login', async () =>
        {
            const driver = await DRIVERS.connected();
            const { url } = await driver.getLoginUrl(VALUES.ORIGIN);
            const { loginKey } = await driver.getLoginUrl(VALUES.ORIGIN);
            const data = identityServer.authorize(url);

            const promise = driver.login(VALUES.ORIGIN, data, loginKey);

            await expect(promise).rejects.toStrictEqual(new LoginFailed('invalid login key'));
        });

        it('should NOT accept an ID token with another nonce', async () =>
        {
            identityServer.overrideNonce(VALUES.UNKNOWN_NONCE);

            const promise = DRIVERS.loggedIn();

            await expect(promise).rejects.toStrictEqual(new LoginFailed('OAUTH_JWT_CLAIM_COMPARISON_FAILED', expect.objectContaining({ code: 'OAUTH_JWT_CLAIM_COMPARISON_FAILED' })));
        });

        it('should NOT accept a denied login', async () =>
        {
            const driver = await DRIVERS.connected();
            const { url, loginKey } = await driver.getLoginUrl(VALUES.ORIGIN);
            const data = identityServer.deny(url);

            const promise = driver.login(VALUES.ORIGIN, data, loginKey);

            await expect(promise).rejects.toStrictEqual(new LoginFailed('access_denied', expect.objectContaining({ error: 'access_denied' })));
        });

        it('should NOT include an unsafe error code in the message', async () =>
        {
            const driver = await DRIVERS.connected();
            const { url, loginKey } = await driver.getLoginUrl(VALUES.ORIGIN);
            const data = { ...identityServer.deny(url), error: VALUES.MULTILINE_ERROR_CODE };

            const promise = driver.login(VALUES.ORIGIN, data, loginKey);

            await expect(promise).rejects.toStrictEqual(new LoginFailed('OAUTH_AUTHORIZATION_RESPONSE_ERROR', expect.objectContaining({ error: VALUES.MULTILINE_ERROR_CODE })));
        });

        it('should NOT accept a rejected code', async () =>
        {
            const driver = await DRIVERS.connected();
            const { url, loginKey } = await driver.getLoginUrl(VALUES.ORIGIN);
            const data = { ...identityServer.authorize(url), code: VALUES.UNKNOWN_CODE };

            const promise = driver.login(VALUES.ORIGIN, data, loginKey);

            await expect(promise).rejects.toStrictEqual(new LoginFailed('invalid_grant', expect.objectContaining({ error: 'invalid_grant' })));
        });

        it('should NOT create a session without user info', async () =>
        {
            identityServer.rejectUserInfoRequests();

            const promise = DRIVERS.loggedIn();

            await expect(promise).rejects.toStrictEqual(new LoginFailed('OAUTH_RESPONSE_IS_NOT_CONFORM', expect.objectContaining({ code: 'OAUTH_RESPONSE_IS_NOT_CONFORM' })));
        });
    });

    describe('.refresh(session)', () =>
    {
        it('should renew the tokens and keep the session data', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();
            const current = { ...session, requester: VALUES.REQUESTER };

            const refreshed = await driver.refresh(current);

            expect(refreshed.id).toBe(session.id);
            expect(refreshed.requester).toEqual(VALUES.REQUESTER);
            expect(refreshed.identity).toEqual(VALUES.IDENTITY);
            expect(refreshed.accessToken).not.toBe(session.accessToken);
            expect(refreshed.refreshToken).not.toBe(session.refreshToken);
        });

        it('should not keep the session key', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();
            const current = { ...session, key: VALUES.SESSION_KEY };

            const refreshed = await driver.refresh(current);

            expect(refreshed.key).toBeUndefined();
        });

        it('should keep the refresh token when no new one is provided', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();
            identityServer.withholdRefreshTokens();

            const first = await driver.refresh(session);
            const second = await driver.refresh(first);

            expect(first.refreshToken).toBe(session.refreshToken);
            expect(second.refreshToken).toBe(session.refreshToken);
            expect(second.accessToken).not.toBe(first.accessToken);
        });

        it('should expire with the access token when the ID token has another lifetime', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();
            identityServer.overrideIdTokenLifetime(VALUES.ID_TOKEN_LIFETIME);

            const before = Date.now();
            const refreshed = await driver.refresh(session);
            const lifetime = refreshed.expires.getTime() - before;

            // The expiration has a precision of seconds

            expect(lifetime).toBeGreaterThan((VALUES.TOKEN_LIFETIME - 2) * 1_000);
            expect(lifetime).toBeLessThan((VALUES.TOKEN_LIFETIME + 60) * 1_000);
        });

        it('should expire with the ID token when the access token lifetime is not provided', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();
            identityServer.overrideIdTokenLifetime(VALUES.ID_TOKEN_LIFETIME);
            identityServer.withholdExpiration();

            const before = Date.now();
            const refreshed = await driver.refresh(session);
            const lifetime = refreshed.expires.getTime() - before;

            // The expiration has a precision of seconds

            expect(lifetime).toBeGreaterThan((VALUES.ID_TOKEN_LIFETIME - 2) * 1_000);
            expect(lifetime).toBeLessThan((VALUES.ID_TOKEN_LIFETIME + 60) * 1_000);
        });

        it('should use the access token lifetime without an ID token', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();
            identityServer.withholdIdTokens();

            const before = Date.now();
            const refreshed = await driver.refresh(session);
            const lifetime = refreshed.expires.getTime() - before;

            // The expiration has a precision of seconds

            expect(refreshed.accessToken).not.toBe(session.accessToken);
            expect(lifetime).toBeGreaterThan((VALUES.TOKEN_LIFETIME - 2) * 1_000);
            expect(lifetime).toBeLessThan((VALUES.TOKEN_LIFETIME + 60) * 1_000);
        });

        it('should NOT refresh a session without a known expiration', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();
            identityServer.withholdIdTokens();
            identityServer.withholdExpiration();

            const promise = driver.refresh(session);

            await expect(promise).rejects.toStrictEqual(new RefreshFailed('missing expiration'));
        });

        it('should NOT refresh a session without a refresh token', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();

            const promise = driver.refresh({ ...session, refreshToken: undefined });

            await expect(promise).rejects.toStrictEqual(new RefreshFailed('missing refresh token'));
        });

        it('should NOT refresh a session with the ID token of another subject', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();
            identityServer.overrideSubject(VALUES.OTHER_SUBJECT);

            const promise = driver.refresh(session);

            await expect(promise).rejects.toStrictEqual(new RefreshFailed('invalid subject'));
        });

        it('should NOT refresh a stored session without a subject', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();
            const identity = { ...session.identity, subject: undefined } as unknown as Identity;

            const promise = driver.refresh({ ...session, identity });

            await expect(promise).rejects.toStrictEqual(new RefreshFailed('missing subject'));
        });

        it('should NOT refresh a session with a rejected refresh token', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();

            const promise = driver.refresh({ ...session, refreshToken: VALUES.UNKNOWN_REFRESH_TOKEN });

            await expect(promise).rejects.toStrictEqual(new RefreshFailed('invalid_grant', expect.objectContaining({ error: 'invalid_grant' })));
        });
    });

    describe('.logout(session)', () =>
    {
        it('should revoke the access and refresh token', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();

            await driver.logout(session);

            expect(identityServer.revokedTokens).toHaveLength(2);
            expect(identityServer.revokedTokens).toEqual(expect.arrayContaining([session.accessToken, session.refreshToken]));
        });

        it('should revoke only the access token without a refresh token', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();

            await driver.logout({ ...session, refreshToken: undefined });

            expect(identityServer.revokedTokens).toEqual([session.accessToken]);
        });

        it('should ignore failed revocations', async () =>
        {
            const [driver, session] = await DRIVERS.loggedIn();
            identityServer.rejectRevocations();

            const promise = driver.logout(session);

            await expect(promise).resolves.toBeUndefined();
        });
    });
});
