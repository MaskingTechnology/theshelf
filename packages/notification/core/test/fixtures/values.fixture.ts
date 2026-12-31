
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
        WITH_DATA: { title: 'Hello, world!', body: 'This is a test notification.', data: { url: '/messages/1' } }
    },

    OPTIONS: { TTL: 60 }
};
