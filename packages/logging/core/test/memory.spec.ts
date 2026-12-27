
import { beforeEach, describe, expect, it } from 'vitest';

import { memoryDriver, MEMORY_LOGS } from './fixtures/index.js';

beforeEach(async () =>
{
    memoryDriver.clear();

    await memoryDriver.log(MEMORY_LOGS.FIRST);
});

describe('Memory', () =>
{
    describe('.logs', () =>
    {
        it('should not change an earlier result when clearing', () =>
        {
            const logs = memoryDriver.logs;

            memoryDriver.clear();

            expect(logs).toStrictEqual([MEMORY_LOGS.FIRST]);
            expect(memoryDriver.logs).toHaveLength(0);
        });

        it('should not change an earlier result when logging', async () =>
        {
            const logs = memoryDriver.logs;

            await memoryDriver.log(MEMORY_LOGS.SECOND);

            expect(logs).toStrictEqual([MEMORY_LOGS.FIRST]);
            expect(memoryDriver.logs).toStrictEqual([MEMORY_LOGS.FIRST, MEMORY_LOGS.SECOND]);
        });

        it('should not change the log when altering a result', () =>
        {
            memoryDriver.logs.pop();

            expect(memoryDriver.logs).toStrictEqual([MEMORY_LOGS.FIRST]);
        });
    });
});
