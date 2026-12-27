
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';

import { consoleDriver, CONSOLE_LEVELS, CONSOLE_LOGS, CONSOLE_METHODS, CONSOLE_RESULTS } from './fixtures/index.js';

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
        it.each(CONSOLE_LEVELS)('should write a %s entry with only console.%s', async (_, method, log, result) =>
        {
            const write = vi.fn();

            CONSOLE_METHODS.forEach(name =>
            {
                vi.spyOn(console, name).mockImplementation(message => { write(name, message); });
            });

            await consoleDriver.log(log);

            expect(write).toHaveBeenCalledExactlyOnceWith(method, result);
        });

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
