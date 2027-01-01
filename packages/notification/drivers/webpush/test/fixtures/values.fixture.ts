
import { generateVAPIDKeys, WebPushError } from 'web-push';

const KEYS = { p256dh: 'p256dh', auth: 'auth' };
const ENDPOINT = 'https://push.example.com/subscription';
const VAPID_KEYS = generateVAPIDKeys();
const VAPID_SUBJECT = 'mailto:push@example.com';

export const VALUES =
{
    KEYS:
    {
        VALID: KEYS,
        WITHOUT_P256DH: { auth: KEYS.auth },
        WITHOUT_AUTH: { p256dh: KEYS.p256dh },
        EMPTY_P256DH: { p256dh: '', auth: KEYS.auth },
        EMPTY_AUTH: { p256dh: KEYS.p256dh, auth: '' }
    },

    ENDPOINTS:
    {
        VALID: 'https://push.example.com/subscription',
        HTTP: 'http://push.example.com/subscription',
        UNPARSABLE: 'not a url',
        INTERNAL: 'https://10.0.0.5:8443/admin'
    },

    SUBSCRIPTIONS:
    {
        VALID: { endpoint: 'https://push.example.com/subscription', keys: KEYS },
        WITHOUT_ENDPOINT: { keys: KEYS },
        WITHOUT_KEYS: { endpoint: 'https://push.example.com/subscription' }
    },

    HOSTS:
    {
        DOMAIN: 'example.com',
        SUBDOMAIN: 'push.example.com',
        NESTED_SUBDOMAIN: 'eu.push.example.com',
        LOOKALIKE: 'notexample.com',
        OTHER: 'push.other.com',
        INTERNAL: '10.0.0.5'
    },

    ALLOWED_HOSTS:
    {
        EXACT: ['push.example.com'],
        UPPERCASE: ['PUSH.Example.com'],
        WILDCARD: ['*.example.com'],
        EMPTY: []
    },

    VAPID_DETAILS:
    {
        VALID: { subject: VAPID_SUBJECT, publicKey: VAPID_KEYS.publicKey, privateKey: VAPID_KEYS.privateKey },
        INVALID_SUBJECT: { subject: 'http://example.com', publicKey: VAPID_KEYS.publicKey, privateKey: VAPID_KEYS.privateKey },
        INVALID_PUBLIC_KEY: { subject: VAPID_SUBJECT, publicKey: 'not-a-key', privateKey: VAPID_KEYS.privateKey },
        INVALID_PRIVATE_KEY: { subject: VAPID_SUBJECT, publicKey: VAPID_KEYS.publicKey, privateKey: 'not-a-key' }
    },

    OPTIONS:
    {
        VALID: { TTL: 60, urgency: 'high', topic: 'new-messages_1' },
        EMPTY: {},
        ZERO_TTL: { TTL: 0 },
        NEGATIVE_TTL: { TTL: -1 },
        STRING_TTL: { TTL: '60' },
        INFINITE_TTL: { TTL: Infinity },
        UNKNOWN_URGENCY: { urgency: 'urgent' },
        INVALID_TOPIC: { topic: 'new messages' },
        EMPTY_TOPIC: { topic: '' },
        LONG_TOPIC: { topic: 'a'.repeat(33) },
        MAXIMUM_TOPIC: { topic: 'a'.repeat(32) },
        TIMEOUT: { timeout: 1_000 },
        VAPID_DETAILS: { vapidDetails: { subject: VAPID_SUBJECT, publicKey: VAPID_KEYS.publicKey, privateKey: VAPID_KEYS.privateKey } },
        GCM_API_KEY: { gcmAPIKey: 'key' },
        HEADERS: { headers: { Authorization: 'secret' } }
    },

    NOTIFICATIONS:
    {
        BASIC: { title: 'Hello', body: 'World' },
        COMPLETE: { title: 'Hello', body: 'World', targetUrl: '/messages/1', data: { messageId: 1 } },
        WITH_EXTRA_FIELD: { title: 'Hello', body: 'World', icon: '/icon.png' },
        WITH_BIGINT_DATA: { title: 'Hello', body: 'World', data: { messageId: 1n } }
    },

    PAYLOADS:
    {
        BASIC: '{"title":"Hello","body":"World"}',
        COMPLETE: '{"title":"Hello","body":"World","targetUrl":"/messages/1","data":{"messageId":1}}'
    },

    ERRORS:
    {
        NOT_FOUND: new WebPushError('Received unexpected response code', 404, {}, '', ENDPOINT),
        GONE: new WebPushError('Received unexpected response code', 410, {}, '', ENDPOINT),
        SERVER_ERROR: new WebPushError('Received unexpected response code', 500, {}, '', ENDPOINT),
        TIMEOUT: new Error('Socket timeout')
    }
};
