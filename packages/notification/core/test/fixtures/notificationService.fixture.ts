
import NotificationService, { MemoryDriver } from '../../src/index.js';

const driver = new MemoryDriver();
const notificationService = new NotificationService(driver);

const unconnectedNotificationService = new NotificationService(new MemoryDriver());

async function empty(): Promise<void>
{
    driver.clear();
}

export { driver, notificationService, unconnectedNotificationService };

export const SEEDS = { empty };
