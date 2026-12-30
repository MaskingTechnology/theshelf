
import { beforeEach, describe, expect, it } from 'vitest';

import { LogLevels } from '@theshelf/logging';

import type { Person } from './fixtures/index.js';
import { driver, failingValidator, logDriver, SEEDS, validator, VALUES } from './fixtures/index.js';

beforeEach(() =>
{
    SEEDS.empty();
});

describe('Validator', () =>
{
    describe('.validate(data, schema)', () =>
    {
        it('should return the result of the driver', () =>
        {
            const result = validator.validate(VALUES.DATA, VALUES.SCHEMA);

            expect(result).toBe(VALUES.RESULT);
            expect(driver.calls).toEqual([{ data: VALUES.DATA, schema: VALUES.SCHEMA }]);
        });

        it('should take unknown data with a typed schema', () =>
        {
            const result = validator.validate<Person>(VALUES.UNKNOWN_DATA, VALUES.SCHEMA);

            expect(result).toBe(VALUES.RESULT);
            expect(driver.calls).toEqual([{ data: VALUES.UNKNOWN_DATA, schema: VALUES.SCHEMA }]);
        });

        it('should rethrow driver errors', () =>
        {
            const error = captureError(() => failingValidator.validate(VALUES.DATA, VALUES.SCHEMA));

            expect(error).toBe(VALUES.ERROR);
        });
    });

    describe('logging', () =>
    {
        it('should log the schema at debug level without the data', () =>
        {
            validator.validate(VALUES.DATA, VALUES.SCHEMA);

            const logs = logDriver.logs;

            expect(logs).toHaveLength(1);
            expect(logs[0].level).toBe(LogLevels.DEBUG);
            expect(logs[0].source).toBe(VALUES.LOG_SOURCES.RESULT);
            expect(logs[0].message).toBe(`Validating schema ${JSON.stringify(VALUES.SCHEMA)}`);
            expect(logs[0].message).not.toContain(VALUES.DATA.name);
        });

        it('should log driver errors once at error level without the data', () =>
        {
            captureError(() => failingValidator.validate(VALUES.DATA, VALUES.SCHEMA));

            const errorLogs = logDriver.logs.filter(log => log.level === LogLevels.ERROR);
            const messages = logDriver.logs.map(log => log.message).join('\n');

            expect(errorLogs).toHaveLength(1);
            expect(errorLogs[0].source).toBe(VALUES.LOG_SOURCES.FAILING);
            expect(errorLogs[0].message).toContain(`Validate schema ${JSON.stringify(VALUES.SCHEMA)} failed with error`);
            expect(errorLogs[0].message).toContain(VALUES.ERROR.message);
            expect(messages).not.toContain(VALUES.DATA.name);
        });
    });
});

function captureError(action: () => unknown): unknown
{
    try
    {
        action();
    }
    catch (error)
    {
        return error;
    }

    return undefined;
}
