
import { WebPushError } from 'web-push';

const KEYS = { p256dh: 'p256dh', auth: 'auth' };
const ENDPOINT = 'https://push.example.com/subscription';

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

    ERRORS:
    {
        NOT_FOUND: new WebPushError('Received unexpected response code', 404, {}, '', ENDPOINT),
        GONE: new WebPushError('Received unexpected response code', 410, {}, '', ENDPOINT),
        SERVER_ERROR: new WebPushError('Received unexpected response code', 500, {}, '', ENDPOINT),
        TIMEOUT: new Error('Socket timeout')
    }
};
