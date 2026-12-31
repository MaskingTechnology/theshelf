
import { sendNotification, setVapidDetails } from 'web-push';

import { NotConnected } from '@theshelf/notification';
import type { Driver } from '@theshelf/notification';

import translateSendError from './utils/translateSendError.js';
import validateSubscription from './utils/validateSubscription.js';

type WebPushConfiguration = { // Vapid details
    subject: string;
    publicKey: string;
    privateKey: string;
    timeout?: number; // Milliseconds
    allowedHosts?: string[]; // An entry '*.example.com' matches any subdomain of example.com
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

    async sendNotification(subscription: unknown, title: string, body: string): Promise<void>
    {
        if (this.#connected === false)
        {
            throw new NotConnected();
        }

        // The subscription comes from the browser. Checking it before sending keeps the
        // server from posting to arbitrary hosts, such as internal services.
        validateSubscription(subscription, this.#configuration.allowedHosts);

        const timeout = this.#configuration.timeout ?? DEFAULT_TIMEOUT;

        try
        {
            await sendNotification(subscription, JSON.stringify({ title, body }), { timeout });
        }
        catch (error)
        {
            throw translateSendError(error);
        }
    }
}
