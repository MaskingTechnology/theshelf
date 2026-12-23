
import type { Identity, Session } from '../../src/index.js';

const IDENTITY: Identity =
{
    subject: 'user-id',
    name: 'John Doe',
    nickname: 'johnny',
    picture: 'https://idp.example.com/john.png',
    email: 'john@example.com',
    email_verified: true
};

const SESSION: Session =
{
    id: 'session-id',
    identity: IDENTITY,
    accessToken: 'secret-access-token',
    refreshToken: 'secret-refresh-token',
    expires: new Date('2030-01-01T00:00:00Z')
};

const REFRESHED_SESSION: Session =
{
    ...SESSION,
    accessToken: 'secret-refreshed-access-token',
    expires: new Date('2030-01-02T00:00:00Z')
};

export const VALUES =
{
    ORIGIN: 'https://application.example.com',
    LOGIN_REQUEST: { url: 'https://idp.example.com/login', loginKey: 'secret-login-key' },
    LOGIN_DATA: { code: 'secret-code', state: 'secret-state' },
    SESSIONS: { FIRST: SESSION, REFRESHED: REFRESHED_SESSION },
    SECRET_PATTERN: /secret-/,

    KEYS: { FIRST: 'key1', UNKNOWN: 'unknown' },
    SECRET: { codeVerifier: 'verifier', nonce: 'nonce' },

    ERROR_MESSAGE: 'Login failure',
    ERROR_CAUSE: new Error('Original failure'),

    // In milliseconds
    TTLS: { DEFAULT: 600_000, POSITIVE: 1_000 },
    INVALID_TTLS: [NaN, 0, -1, Infinity, -Infinity],
    CLEANUP_INTERVAL: 60_000,
    CONNECT_DELAY: 10
};
