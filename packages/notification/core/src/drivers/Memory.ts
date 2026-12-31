
import type { Driver } from '../definitions/interfaces.js';
import NotConnected from '../errors/NotConnected.js';

type Notification = {
    subscription: unknown;
    title: string;
    body: string;
    options: unknown;
};

export default class Memory implements Driver
{
    readonly #notifications: Notification[] = [];

    #connected = false;

    get name(): string { return Memory.name; }

    get connected(): boolean { return this.#connected; }

    get notifications(): Notification[] { return [...this.#notifications]; }

    async connect(): Promise<void>
    {
        this.#connected = true;
    }

    async disconnect(): Promise<void>
    {
        this.#connected = false;
    }

    async sendNotification(subscription: unknown, title: string, body: string, options?: unknown): Promise<void>
    {
        if (this.#connected === false)
        {
            throw new NotConnected();
        }

        this.#notifications.push({ subscription, title, body, options });
    }

    clear(): void
    {
        this.#notifications.length = 0;
    }
}
