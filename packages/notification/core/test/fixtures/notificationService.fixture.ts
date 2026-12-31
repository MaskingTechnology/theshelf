
import NotificationService, { MemoryDriver } from '../../src/index.js';

const driver = new MemoryDriver();
const notificationService = new NotificationService(driver);

const unconnectedNotificationService = new NotificationService(new MemoryDriver());

const connectionDriver = new MemoryDriver();
const connectionNotificationService = new NotificationService(connectionDriver);

async function empty(): Promise<void>
{
    driver.clear();

    await connectionDriver.disconnect();
}

export { driver, notificationService, unconnectedNotificationService, connectionDriver, connectionNotificationService };

export const SEEDS = { empty };
