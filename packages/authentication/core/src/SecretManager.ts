
import InvalidTTL from './errors/InvalidTTL.js';

type Entry<T> = {
    secret: T;
    expiresAt: number;
};

const DEFAULT_TTL = 600_000;
const CLEANUP_INTERVAL = 60_000;

export default class SecretManager<T>
{
    readonly #cache = new Map<string, Entry<T>>();
    readonly #ttl: number;

    #cleanupInterval?: NodeJS.Timeout;

    constructor(ttl = DEFAULT_TTL)
    {
        this.#validateTTL(ttl);

        this.#ttl = ttl;
    }

    get size(): number
    {
        return this.#cache.size;
    }

    set(key: string, secret: T): void
    {
        const entry: Entry<T> =
        {
            secret,
            expiresAt: Date.now() + this.#ttl
        };

        this.#cache.set(key, entry);
    }

    get(key: string): T | undefined
    {
        const entry = this.#cache.get(key);

        if (entry === undefined) return;

        this.#cache.delete(key);

        if (entry.expiresAt < Date.now())
        {
            return;
        }

        return entry.secret;
    }

    start(): void
    {
        if (this.#cleanupInterval !== undefined) return;

        this.#cleanupInterval = setInterval(() => this.#cleanup(), CLEANUP_INTERVAL);
        this.#cleanupInterval.unref();
    }

    stop(): void
    {
        clearInterval(this.#cleanupInterval);

        this.#cache.clear();
        this.#cleanupInterval = undefined;
    }

    #validateTTL(ttl: number): void
    {
        if (Number.isFinite(ttl) === false || ttl <= 0)
        {
            throw new InvalidTTL();
        }
    }

    #cleanup(): void
    {
        const now = Date.now();

        for (const [key, entry] of this.#cache.entries())
        {
            if (entry.expiresAt < now)
            {
                this.#cache.delete(key);
            }
        }
    }
}
