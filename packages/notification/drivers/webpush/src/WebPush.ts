
import { sendNotification } from 'web-push';

import { NotConnected } from '@theshelf/notification';
import type { Driver, Notification } from '@theshelf/notification';

import type { WebPushConfiguration } from './definitions/types.js';
import translateSendError from './utils/translateSendError.js';
import validateOptions from './utils/validateOptions.js';
import validateSubscription from './utils/validateSubscription.js';
import validateVapidDetails from './utils/validateVapidDetails.js';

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

        validateVapidDetails(this.#configuration.vapidDetails);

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

        // The subscription comes from the browser. Checking it before sending keeps the
        // server from posting to arbitrary hosts, such as internal services.
        validateSubscription(subscription, this.#configuration.allowedHosts);
        validateOptions(options);

        // The VAPID details are passed per send, because setVapidDetails is global
        // to the web-push module and would be shared by all driver instances.
        const { vapidDetails, proxy, agent } = this.#configuration;
        const timeout = this.#configuration.timeout ?? DEFAULT_TIMEOUT;

        // Only the known fields are sent, so extra properties never end up in the payload.
        const { title, body, targetUrl, data } = notification;
        const payload = JSON.stringify({ title, body, targetUrl, data });

        try
        {
            await sendNotification(subscription, payload, { ...options, vapidDetails, timeout, proxy, agent });
        }
        catch (error)
        {
            throw translateSendError(error);
        }
    }
}
