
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
    TTLS: { EXPIRED: -1, POSITIVE: 1_000 },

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

    REQUESTER: { id: 'requester-id' },

    UNKNOWN_NONCE: 'unknown-nonce',

    KEYS: { FIRST: 'key1', UNKNOWN: 'unknown' },

    SECRET: { codeVerifier: 'verifier', nonce: 'nonce' }
};
