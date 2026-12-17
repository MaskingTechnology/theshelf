
import type { RedisClientType } from 'redis';
import { createClient } from 'redis';

import type { CacheItem, Driver } from '@theshelf/caching';

export type RedisConfiguration = {
    readonly url: string;
};

const MILLISECONDS_PER_SECOND = 1_000;

export default class Redis implements Driver
{
    readonly #client: RedisClientType;

    constructor(configuration: RedisConfiguration)
    {
        const options =
        {
            url: configuration.url
        };

        this.#client = createClient(options);
    }

    get name(): string { return Redis.name; }

    get connected(): boolean { return this.#client.isReady; }

    async connect(): Promise<void>
    {
        if (this.connected === true)
        {
            return;
        }

        await this.#client.connect();
    }

    async disconnect(): Promise<void>
    {
        if (this.connected === false)
        {
            return;
        }

        await this.#client.quit();
    }

    async get<T>(key: string): Promise<CacheItem<T> | undefined>
    {
        const redisValue = await this.#client.get(key);
        
        if (redisValue === null) return undefined;

        const item = JSON.parse(redisValue);

        return item as CacheItem<T>;
    }

    async set<T>(item: CacheItem<T>): Promise<void>
    {
        const key = item.key;
        const value = JSON.stringify(item);
        const expires = item.ttl !== undefined ? Math.max(1, Math.ceil(item.ttl / MILLISECONDS_PER_SECOND)) : undefined;
        const options = expires !== undefined ? { EX: expires } : undefined;

        await this.#client.set(key, value, options);
    }

    async delete(key: string): Promise<void>
    {
        await this.#client.del(key);
    }
}
