
import { InvalidOptions } from '@theshelf/notification';

import type { WebPushOptions } from '../definitions/types.js';

const ALLOWED_KEYS = ['TTL', 'urgency', 'topic'];
const URGENCIES = ['very-low', 'low', 'normal', 'high'];
const TOPIC_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

export default function validateOptions(options: unknown): asserts options is WebPushOptions | undefined
{
    if (options === undefined) return;

    if (typeof options !== 'object' || options === null)
    {
        throw new InvalidOptions();
    }

    // Infrastructure and VAPID options come from the configuration only, so a
    // tenant cannot redirect requests or sign them with other keys.
    for (const key of Object.keys(options))
    {
        if (ALLOWED_KEYS.includes(key) === false)
        {
            throw new InvalidOptions(key);
        }
    }

    const { TTL, urgency, topic } = options as Partial<Record<keyof WebPushOptions, unknown>>;

    if (TTL !== undefined && (typeof TTL !== 'number' || Number.isFinite(TTL) === false || TTL < 0))
    {
        throw new InvalidOptions('TTL');
    }

    if (urgency !== undefined && (typeof urgency !== 'string' || URGENCIES.includes(urgency) === false))
    {
        throw new InvalidOptions('urgency');
    }

    if (topic !== undefined && (typeof topic !== 'string' || TOPIC_PATTERN.test(topic) === false))
    {
        throw new InvalidOptions('topic');
    }
}
