
import type { Driver } from '../definitions/interfaces.js';
import type { Notification } from '../definitions/types.js';
import NotConnected from '../errors/NotConnected.js';

type SentNotification = {
    subscription: unknown;
    notification: Notification<unknown>;
    options: unknown;
};

export default class Memory implements Driver
{
    readonly #notifications: SentNotification[] = [];

    #connected = false;

    get name(): string { return Memory.name; }

    get connected(): boolean { return this.#connected; }

    get notifications(): SentNotification[] { return [...this.#notifications]; }

    async connect(): Promise<void>
    {
        this.#connected = true;
    }

    async disconnect(): Promise<void>
    {
        this.#connected = false;
    }

    async sendNotification(subscription: unknown, notification: Notification<unknown>, options?: unknown): Promise<void>
    {
        if (this.#connected === false)
        {
            throw new NotConnected();
        }

        this.#notifications.push({ subscription, notification, options });
    }

    clear(): void
    {
        this.#notifications.length = 0;
    }
}
