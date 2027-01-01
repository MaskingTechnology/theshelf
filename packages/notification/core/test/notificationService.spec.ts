
import { beforeAll, afterAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

import { NotConnected } from '../src/index.js';

import { driver, notificationService, unconnectedNotificationService, connectionDriver, connectionNotificationService, SEEDS, VALUES } from './fixtures/index.js';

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

afterEach(() =>
{
    vi.restoreAllMocks();
});

describe('NotificationService', () =>
{
    describe('.connect()', () =>
    {
        it('should connect the driver', async () =>
        {
            await connectionNotificationService.connect();

            expect(connectionNotificationService.connected).toBe(true);
        });

        it('should do nothing when already connected', async () =>
        {
            await connectionNotificationService.connect();
            const connect = vi.spyOn(connectionDriver, 'connect');

            await connectionNotificationService.connect();

            expect(connect).not.toHaveBeenCalled();
            expect(connectionNotificationService.connected).toBe(true);
        });
    });

    describe('.disconnect()', () =>
    {
        it('should disconnect the driver', async () =>
        {
            await connectionNotificationService.connect();

            await connectionNotificationService.disconnect();

            expect(connectionNotificationService.connected).toBe(false);
        });

        it('should do nothing when already disconnected', async () =>
        {
            const disconnect = vi.spyOn(connectionDriver, 'disconnect');

            await connectionNotificationService.disconnect();

            expect(disconnect).not.toHaveBeenCalled();
            expect(connectionNotificationService.connected).toBe(false);
        });
    });

    describe('availability', () =>
    {
        it('should NOT send notifications without a connection', async () =>
        {
            const promise = unconnectedNotificationService.sendNotification(VALUES.SUBSCRIPTION, VALUES.NOTIFICATIONS.BASIC);

            await expect(promise).rejects.toStrictEqual(new NotConnected());
        });
    });

    describe('.sendNotification(subscription, notification, options)', () =>
    {
        it('should send a notification to the given subscription', async () =>
        {
            await notificationService.sendNotification(VALUES.SUBSCRIPTION, VALUES.NOTIFICATIONS.BASIC);

            expect(driver.notifications).toStrictEqual([
                { subscription: VALUES.SUBSCRIPTION, notification: VALUES.NOTIFICATIONS.BASIC, options: undefined }
            ]);
        });

        it('should pass the target url to the driver', async () =>
        {
            await notificationService.sendNotification(VALUES.SUBSCRIPTION, VALUES.NOTIFICATIONS.WITH_TARGET_URL);

            expect(driver.notifications).toStrictEqual([
                { subscription: VALUES.SUBSCRIPTION, notification: VALUES.NOTIFICATIONS.WITH_TARGET_URL, options: undefined }
            ]);
        });

        it('should pass the notification data to the driver', async () =>
        {
            await notificationService.sendNotification(VALUES.SUBSCRIPTION, VALUES.NOTIFICATIONS.WITH_DATA);

            expect(driver.notifications).toStrictEqual([
                { subscription: VALUES.SUBSCRIPTION, notification: VALUES.NOTIFICATIONS.WITH_DATA, options: undefined }
            ]);
        });

        it('should pass the options to the driver', async () =>
        {
            await notificationService.sendNotification(VALUES.SUBSCRIPTION, VALUES.NOTIFICATIONS.BASIC, VALUES.OPTIONS);

            expect(driver.notifications).toStrictEqual([
                { subscription: VALUES.SUBSCRIPTION, notification: VALUES.NOTIFICATIONS.BASIC, options: VALUES.OPTIONS }
            ]);
        });
    });
});
