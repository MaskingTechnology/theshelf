
export const VALUES =
{
    ORIGIN: 'https://application.example.com',
    REDIRECT_PATH: '/login',
    REDIRECT_URL: 'https://application.example.com/login',
    INVALID_REDIRECT_PATHS: ['/login?idp=main', '/login?', '/login#main', '/login#'],
    SCOPE: 'openid profile email',
    OFFLINE_SCOPE: 'openid profile email offline_access',
    INVALID_SCOPES: ['', 'profile email', 'openid2 profile'],

    CLIENT: { id: 'client-id', secret: 'client-secret' },

    SIGNING_SECRETS: { OWN: 'own-signing-secret', OTHER: 'other-signing-secret', EMPTY: '' },

    // In seconds
    TOKEN_LIFETIME: 300,
    ID_TOKEN_LIFETIME: 3_600,

    // In milliseconds
    TTLS: { POSITIVE: 1_000, INVALID: NaN },

    USER_INFO:
    {
        sub: 'user-id',
        name: 'John Doe',
        nickname: 'johnny',
        picture: 'https://idp.example.com/john.png',
        email: 'john@example.com',
        email_verified: true
    },

    IDENTITY:
    {
        subject: 'user-id',
        name: 'John Doe',
        nickname: 'johnny',
        picture: 'https://idp.example.com/john.png',
        email: 'john@example.com',
        email_verified: true
    },

    // Overrides the optional claims of the user info
    MISSING_CLAIMS:
    {
        name: undefined,
        nickname: undefined,
        picture: undefined,
        email: undefined,
        email_verified: undefined
    },

    IDENTITY_WITHOUT_CLAIMS:
    {
        subject: 'user-id',
        name: undefined,
        nickname: undefined,
        picture: undefined,
        email: undefined,
        email_verified: false
    },

    EMAIL_VERIFICATIONS:
    [
        [true, true],
        ['true', true],
        [false, false],
        ['false', false],
        [undefined, false]
    ],

    REQUESTER: { id: 'requester-id' },

    OTHER_SUBJECT: 'other-user-id',

    UNKNOWN_NONCE: 'unknown-nonce',
    UNKNOWN_LOGIN_KEY: 'unknown-login-key',
    SESSION_KEY: 'session-key',
    UNKNOWN_CODE: 'unknown-code',
    UNKNOWN_REFRESH_TOKEN: 'unknown-refresh-token',
    UNKNOWN_CLIENT_SECRET: 'unknown-client-secret',

    MULTILINE_ERROR_CODE: 'access_denied\nforged log line'
};
