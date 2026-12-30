
import NotificationService, { MemoryDriver } from '../../src/index.js';

const driver = new MemoryDriver();
const notificationService = new NotificationService(driver);

async function empty(): Promise<void>
{
    driver.clear();
}

export { driver, notificationService };

export const SEEDS = { empty };
