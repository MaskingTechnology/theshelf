
export const VALUES =
{
    ORIGIN: 'https://application.example.com',
    REDIRECT_PATH: '/login',
    REDIRECT_URL: 'https://application.example.com/login',
    SCOPE: 'openid profile email',

    CLIENT: { id: 'client-id', secret: 'client-secret' },

    SIGNING_SECRETS: { OWN: 'own-signing-secret', OTHER: 'other-signing-secret' },

    // In seconds
    TOKEN_LIFETIME: 300,

    // In milliseconds
    TTLS: { EXPIRED: -1 },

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
        name: 'John Doe',
        nickname: 'johnny',
        picture: 'https://idp.example.com/john.png',
        email: 'john@example.com',
        email_verified: true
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

    UNKNOWN_NONCE: 'unknown-nonce',
    UNKNOWN_LOGIN_KEY: 'unknown-login-key',
    UNKNOWN_CODE: 'unknown-code',
    UNKNOWN_REFRESH_TOKEN: 'unknown-refresh-token',
    UNKNOWN_CLIENT_SECRET: 'unknown-client-secret',

    MULTILINE_ERROR_CODE: 'access_denied\nforged log line'
};
