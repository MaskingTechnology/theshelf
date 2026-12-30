
import type { PushSubscription } from 'web-push';
import { sendNotification, setVapidDetails } from 'web-push';

import { NotConnected } from '@theshelf/notification';
import type { Driver } from '@theshelf/notification';

type WebPushConfiguration = { // Vapid details
    subject: string;
    publicKey: string;
    privateKey: string;
};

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

        this.#connected = true;

        setVapidDetails(this.#configuration.subject, this.#configuration.publicKey, this.#configuration.privateKey);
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

        await sendNotification(subscription, JSON.stringify({ title, body }));
    }
}
