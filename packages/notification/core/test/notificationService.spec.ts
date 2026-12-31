
import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';

import { driver, notificationService, SEEDS, VALUES } from './fixtures/index.js';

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
