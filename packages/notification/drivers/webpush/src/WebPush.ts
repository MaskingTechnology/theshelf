
import type { PushSubscription } from 'web-push';
import { sendNotification, setVapidDetails } from 'web-push';

import { NotConnected } from '@theshelf/notification';
import type { Driver } from '@theshelf/notification';

type WebPushConfiguration = { // Vapid details
    subject: string;
    publicKey: string;
    privateKey: string;
    timeout?: number; // Milliseconds
};

const DEFAULT_TIMEOUT = 10_000;

export default class WebPush implements Driver
{
    readonly #configuration: WebPushConfiguration;

    #connected = false;

    constructor(configuration: WebPushConfiguration)
    {
        this.#configuration = configuration;
    }

    get name(): string { return WebPush.name; }

    get connected(): boolean { return this.#connected; }

    async connect(): Promise<void>
    {
        if (this.connected === true)
        {
            return;
        }

        setVapidDetails(this.#configuration.subject, this.#configuration.publicKey, this.#configuration.privateKey);

        this.#connected = true;
    }

    async disconnect(): Promise<void>
    {
        this.#connected = false;
    }

    async sendNotification(subscription: PushSubscription, title: string, body: string): Promise<void>
    {
        if (this.#connected === false)
        {
            throw new NotConnected();
        }

        const timeout = this.#configuration.timeout ?? DEFAULT_TIMEOUT;

        await sendNotification(subscription, JSON.stringify({ title, body }), { timeout });
    }
}
