
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';

import { consoleDriver, CONSOLE_LOGS, CONSOLE_RESULTS } from './fixtures/index.js';

describe('Console', () =>
{
    let consoleInfo: MockInstance<typeof console.info>;

    beforeEach(() =>
    {
        consoleInfo = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    });

    afterEach(() =>
    {
        vi.restoreAllMocks();
    });

    describe('.log(log)', () =>
    {
        it('should not let a message forge an entry', async () =>
        {
            await consoleDriver.log(CONSOLE_LOGS.FORGED);

            expect(consoleInfo).toHaveBeenCalledExactlyOnceWith(CONSOLE_RESULTS.FORGED);
        });

        it('should indent every continuation line', async () =>
        {
            await consoleDriver.log(CONSOLE_LOGS.LINE_BREAKS);

            expect(consoleInfo).toHaveBeenCalledExactlyOnceWith(CONSOLE_RESULTS.LINE_BREAKS);
        });

        it('should make control characters visible', async () =>
        {
            await consoleDriver.log(CONSOLE_LOGS.CONTROL_CHARACTERS);

            expect(consoleInfo).toHaveBeenCalledExactlyOnceWith(CONSOLE_RESULTS.CONTROL_CHARACTERS);
        });

        it('should keep tabs', async () =>
        {
            await consoleDriver.log(CONSOLE_LOGS.TAB);

            expect(consoleInfo).toHaveBeenCalledExactlyOnceWith(CONSOLE_RESULTS.TAB);
        });

        it('should keep a stack trace readable', async () =>
        {
            await consoleDriver.log(CONSOLE_LOGS.STACK);

            expect(consoleInfo).toHaveBeenCalledExactlyOnceWith(CONSOLE_RESULTS.STACK);
        });
    });
});
