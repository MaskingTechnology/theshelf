
export const VALUES =
{
    SUBSCRIPTION:
    {
        endpoint: 'https://push.example.com/subscription',
        keys: { p256dh: 'p256dh', auth: 'auth' }
    },

    NOTIFICATIONS:
    {
        BASIC: { title: 'Hello, world!', body: 'This is a test notification.' },
        WITH_TARGET_URL: { title: 'Hello, world!', body: 'This is a test notification.', targetUrl: '/messages/1' },
        WITH_DATA: { title: 'Hello, world!', body: 'This is a test notification.', data: { messageId: 1 } }
    },

    OPTIONS: { TTL: 60 }
};
