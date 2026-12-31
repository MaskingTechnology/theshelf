
import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';

import { NotConnected } from '../src/index.js';

import { driver, notificationService, unconnectedNotificationService, SEEDS, VALUES } from './fixtures/index.js';

beforeAll(async () =>
{
    await notificationService.connect();
});

afterAll(async () =>
{
    await notificationService.disconnect();
});

beforeEach(async () =>
{
    await SEEDS.empty();
});

describe('NotificationService', () =>
{
    describe('availability', () =>
    {
        it('should NOT send notifications without a connection', async () =>
        {
            const promise = unconnectedNotificationService.sendNotification(VALUES.SUBSCRIPTION, VALUES.NOTIFICATION.TITLE, VALUES.NOTIFICATION.BODY);

            await expect(promise).rejects.toStrictEqual(new NotConnected());
        });
    });

    describe('.sendNotification(subscription, title, body, options)', () =>
    {
        it('should send a notification to the given subscription', async () =>
        {
            await notificationService.sendNotification(VALUES.SUBSCRIPTION, VALUES.NOTIFICATION.TITLE, VALUES.NOTIFICATION.BODY);

            expect(driver.notifications).toStrictEqual([
                { subscription: VALUES.SUBSCRIPTION, title: VALUES.NOTIFICATION.TITLE, body: VALUES.NOTIFICATION.BODY, options: undefined }
            ]);
        });

        it('should pass the options to the driver', async () =>
        {
            await notificationService.sendNotification(VALUES.SUBSCRIPTION, VALUES.NOTIFICATION.TITLE, VALUES.NOTIFICATION.BODY, VALUES.OPTIONS);

            expect(driver.notifications).toStrictEqual([
                { subscription: VALUES.SUBSCRIPTION, title: VALUES.NOTIFICATION.TITLE, body: VALUES.NOTIFICATION.BODY, options: VALUES.OPTIONS }
            ]);
        });
    });
});
