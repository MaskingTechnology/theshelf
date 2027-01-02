
import { inspect } from 'node:util';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';

import Logger, { InvalidLogLevel, LogError, LogFailed, LogLevels } from '../src/index.js';
import type { ErrorHandler } from '../src/index.js';

import { logger, driver, preparedLog, FAILURES, INVALID_LEVELS, SOURCES, TIMESTAMP, VALUES, RESULTS } from './fixtures/index.js';

beforeEach(() =>
{
    driver.clear();
    logger.logLevel = LogLevels.DEBUG;
});

describe('Logger', () =>
{
    describe('levels', () =>
    {
        it('should respect DEBUG level', async () =>
        {
            logger.logLevel = LogLevels.DEBUG;

            await logger.debug('debug');
            await logger.info('info');
            await logger.warn('warn');
            await logger.error('error');
            await logger.fatal('fatal');

            const logs = driver.logs;

            expect(logs).toHaveLength(5);
            expect(logs[0].level).toEqual(LogLevels.DEBUG);
            expect(logs[1].level).toEqual(LogLevels.INFO);
            expect(logs[2].level).toEqual(LogLevels.WARN);
            expect(logs[3].level).toEqual(LogLevels.ERROR);
            expect(logs[4].level).toEqual(LogLevels.FATAL);
        });

        it('should respect INFO level', async () =>
        {
            logger.logLevel = LogLevels.INFO;

            await logger.debug('debug');
            await logger.info('info');
            await logger.warn('warn');
            await logger.error('error');
            await logger.fatal('fatal');

            const logs = driver.logs;

            expect(logs).toHaveLength(4);
            expect(logs[0].level).toEqual(LogLevels.INFO);
            expect(logs[1].level).toEqual(LogLevels.WARN);
            expect(logs[2].level).toEqual(LogLevels.ERROR);
            expect(logs[3].level).toEqual(LogLevels.FATAL);
        });

        it('should respect WARN level', async () =>
        {
            logger.logLevel = LogLevels.WARN;

            await logger.debug('debug');
            await logger.info('info');
            await logger.warn('warn');
            await logger.error('error');
            await logger.fatal('fatal');

            const logs = driver.logs;

            expect(logs).toHaveLength(3);
            expect(logs[0].level).toEqual(LogLevels.WARN);
            expect(logs[1].level).toEqual(LogLevels.ERROR);
            expect(logs[2].level).toEqual(LogLevels.FATAL);
        });

        it('should respect ERROR level', async () =>
        {
            logger.logLevel = LogLevels.ERROR;

            await logger.debug('debug');
            await logger.info('info');
            await logger.warn('warn');
            await logger.error('error');
            await logger.fatal('fatal');

            const logs = driver.logs;

            expect(logs).toHaveLength(2);
            expect(logs[0].level).toEqual(LogLevels.ERROR);
            expect(logs[1].level).toEqual(LogLevels.FATAL);
        });

        it('should respect FATAL level', async () =>
        {
            logger.logLevel = LogLevels.FATAL;

            await logger.debug('debug');
            await logger.info('info');
            await logger.warn('warn');
            await logger.error('error');
            await logger.fatal('fatal');

            const logs = driver.logs;

            expect(logs).toHaveLength(1);
            expect(logs[0].level).toEqual(LogLevels.FATAL);
        });

        it('should use DEBUG as the default level', async () =>
        {
            const defaultLogger = new Logger(driver);

            await defaultLogger.debug(VALUES.TEXT);

            expect(defaultLogger.logLevel).toEqual(LogLevels.DEBUG);
            expect(driver.logs).toHaveLength(1);
        });

        it('should return the level that was set', () =>
        {
            const warnLogger = new Logger(driver);
            warnLogger.logLevel = LogLevels.WARN;

            expect(warnLogger.logLevel).toEqual(LogLevels.WARN);
        });

        it.each(INVALID_LEVELS)('should reject %s and keep the current level', (_, level) =>
        {
            const warnLogger = new Logger(driver);
            warnLogger.logLevel = LogLevels.WARN;

            const setLevel = () => { warnLogger.logLevel = level; };

            expect(setLevel).toThrow(new InvalidLogLevel());
            expect(setLevel).toThrow(LogError);
            expect(warnLogger.logLevel).toEqual(LogLevels.WARN);
        });
    });

    describe('.log(log)', () =>
    {
        it('should pass a prepared entry unchanged, regardless of the level', async () =>
        {
            const fatalLogger = new Logger(driver, SOURCES.APPLICATION);
            fatalLogger.logLevel = LogLevels.FATAL;

            await fatalLogger.log(preparedLog);

            expect(driver.logs).toStrictEqual([preparedLog]);
        });
    });

    describe('timestamps', () =>
    {
        beforeEach(() =>
        {
            vi.useFakeTimers({ now: new Date(TIMESTAMP) });
        });

        afterEach(() =>
        {
            vi.useRealTimers();
        });

        it('should use the current time in ISO 8601 format', async () =>
        {
            await new Logger(driver).info(VALUES.TEXT);

            expect(driver.logs).toHaveLength(1);
            expect(driver.logs[0].timestamp).toEqual(TIMESTAMP);
        });
    });

    describe('sources', () =>
    {
        it('should use the default source', async () =>
        {
            const defaultLogger = new Logger(driver);

            await defaultLogger.info(VALUES.TEXT);

            expect(driver.logs).toHaveLength(1);
            expect(driver.logs[0].source).toEqual(SOURCES.DEFAULT);
        });

        it('should use a given source', async () =>
        {
            const applicationLogger = new Logger(driver, SOURCES.APPLICATION);

            await applicationLogger.info(VALUES.TEXT);

            expect(driver.logs).toHaveLength(1);
            expect(driver.logs[0].source).toEqual(SOURCES.APPLICATION);
        });
    });

    describe('.for(source)', () =>
    {
        it('should extend the default source', async () =>
        {
            const childLogger = new Logger(driver).for(SOURCES.FACADE);

            await childLogger.info(VALUES.TEXT);

            expect(driver.logs).toHaveLength(1);
            expect(driver.logs[0].source).toEqual(SOURCES.DEFAULT_FACADE);
        });

        it('should nest sources', async () =>
        {
            const childLogger = new Logger(driver, SOURCES.APPLICATION).for(SOURCES.FACADE).for(SOURCES.DRIVER);

            await childLogger.info(VALUES.TEXT);

            expect(driver.logs).toHaveLength(1);
            expect(driver.logs[0].source).toEqual(SOURCES.APPLICATION_DRIVER);
        });

        it('should share the driver without changing the source of the parent', async () =>
        {
            const parentLogger = new Logger(driver, SOURCES.APPLICATION);
            const childLogger = parentLogger.for(SOURCES.FACADE);

            await childLogger.info(VALUES.TEXT);
            await parentLogger.info(VALUES.TEXT);

            const logs = driver.logs;

            expect(logs).toHaveLength(2);
            expect(logs[0].source).toEqual(SOURCES.APPLICATION_FACADE);
            expect(logs[1].source).toEqual(SOURCES.APPLICATION);
        });

        it('should copy the log level of the parent', async () =>
        {
            const parentLogger = new Logger(driver);
            parentLogger.logLevel = LogLevels.WARN;

            const childLogger = parentLogger.for(SOURCES.FACADE);

            await childLogger.info(VALUES.TEXT);
            await childLogger.warn(VALUES.TEXT);

            expect(childLogger.logLevel).toEqual(LogLevels.WARN);
            expect(driver.logs).toHaveLength(1);
            expect(driver.logs[0].level).toEqual(LogLevels.WARN);
        });

        it('should not follow a later log level change of the parent', async () =>
        {
            const parentLogger = new Logger(driver);
            parentLogger.logLevel = LogLevels.WARN;

            const childLogger = parentLogger.for(SOURCES.FACADE);
            parentLogger.logLevel = LogLevels.DEBUG;

            await childLogger.info(VALUES.TEXT);

            expect(childLogger.logLevel).toEqual(LogLevels.WARN);
            expect(driver.logs).toHaveLength(0);
        });
    });

    describe('messages', () =>
    {
        it('should join several arguments with a space', async () =>
        {
            await logger.error(...VALUES.ARGUMENTS);

            const logs = driver.logs;

            expect(logs).toHaveLength(1);
            expect(logs[0].message).toEqual(RESULTS.ARGUMENTS);
        });

        it('should convert primitive values', async () =>
        {
            await logger.info(VALUES.TEXT);
            await logger.info(VALUES.BOOLEAN);
            await logger.info(VALUES.NUMBER);
            await logger.info(VALUES.BIGINT);
            await logger.info(VALUES.SYMBOL);

            const logs = driver.logs;

            expect(logs).toHaveLength(5);
            expect(logs[0].message).toEqual(RESULTS.TEXT);
            expect(logs[1].message).toEqual(RESULTS.BOOLEAN);
            expect(logs[2].message).toEqual(RESULTS.NUMBER);
            expect(logs[3].message).toEqual(RESULTS.BIGINT);
            expect(logs[4].message).toEqual(RESULTS.SYMBOL);
        });

        it('should convert no values', async () =>
        {
            await logger.info(VALUES.UNDEFINED);
            await logger.info(VALUES.NULL);

            const logs = driver.logs;

            expect(logs).toHaveLength(2);
            expect(logs[0].message).toEqual(RESULTS.UNDEFINED);
            expect(logs[1].message).toEqual(RESULTS.NULL);
        });

        it('should convert a function value', async () =>
        {
            await logger.info(VALUES.FUNCTION);

            const logs = driver.logs;
            
            expect(logs).toHaveLength(1);
            expect(logs[0].message).toEqual(RESULTS.FUNCTION);
        });

        it('should convert an array value', async () =>
        {
            await logger.info(VALUES.ARRAY);

            const logs = driver.logs;
            
            expect(logs).toHaveLength(1);
            expect(logs[0].message).toEqual(RESULTS.ARRAY);
        });

        it('should convert nested and empty arrays', async () =>
        {
            await logger.info(VALUES.NESTED_ARRAY);
            await logger.info(VALUES.EMPTY_ARRAY);

            const logs = driver.logs;

            expect(logs).toHaveLength(2);
            expect(logs[0].message).toEqual(RESULTS.NESTED_ARRAY);
            expect(logs[1].message).toEqual(RESULTS.EMPTY_ARRAY);
        });

        it('should convert an object value', async () =>
        {
            await logger.info(VALUES.OBJECT);

            const logs = driver.logs;
            
            expect(logs).toHaveLength(1);
            expect(logs[0].message).toEqual(RESULTS.OBJECT);
        });

        it('should convert an error value', async () =>
        {
            await logger.info(VALUES.ERROR_STACK);
            await logger.info(VALUES.ERROR_MESSAGE);

            const logs = driver.logs;
            
            expect(logs).toHaveLength(2);
            expect(logs[0].message).toEqual(RESULTS.ERROR_STACK);
            expect(logs[1].message).toEqual(RESULTS.ERROR_MESSAGE);
        });

        it('should include the cause of an error', async () =>
        {
            await logger.info(VALUES.ERROR_NESTED_CAUSE);
            await logger.info(VALUES.ERROR_VALUE_CAUSE);

            const logs = driver.logs;

            expect(logs).toHaveLength(2);
            expect(logs[0].message).toEqual(RESULTS.ERROR_NESTED_CAUSE);
            expect(logs[1].message).toEqual(RESULTS.ERROR_VALUE_CAUSE);
        });

        it('should include the inner errors of an aggregate error', async () =>
        {
            await logger.info(VALUES.ERROR_AGGREGATE);

            const logs = driver.logs;

            expect(logs).toHaveLength(1);
            expect(logs[0].message).toEqual(RESULTS.ERROR_AGGREGATE);
        });

        it('should mark a circular cause of an error', async () =>
        {
            await logger.info(VALUES.ERROR_CIRCULAR_CAUSE);

            const logs = driver.logs;

            expect(logs).toHaveLength(1);
            expect(logs[0].message).toEqual(RESULTS.ERROR_CIRCULAR_CAUSE);
        });

        it('should mark circular references', async () =>
        {
            await logger.info(VALUES.CIRCULAR_OBJECT);
            await logger.info(VALUES.CIRCULAR_ARRAY);

            const logs = driver.logs;

            expect(logs).toHaveLength(2);
            expect(logs[0].message).toEqual(RESULTS.CIRCULAR_OBJECT);
            expect(logs[1].message).toEqual(RESULTS.CIRCULAR_ARRAY);
        });

        it('should convert repeated references that are not circular', async () =>
        {
            await logger.info(VALUES.REPEATED_OBJECT);
            await logger.info(VALUES.REPEATED_ARRAY);

            const logs = driver.logs;

            expect(logs).toHaveLength(2);
            expect(logs[0].message).toEqual(RESULTS.REPEATED_OBJECT);
            expect(logs[1].message).toEqual(RESULTS.REPEATED_ARRAY);
        });

        it('should convert a nested bigint value', async () =>
        {
            await logger.info(VALUES.NESTED_BIGINT);

            const logs = driver.logs;

            expect(logs).toHaveLength(1);
            expect(logs[0].message).toEqual(RESULTS.NESTED_BIGINT);
        });

        it('should replace a value that cannot be serialized', async () =>
        {
            await logger.info(VALUES.THROWING_OBJECT);

            const logs = driver.logs;

            expect(logs).toHaveLength(1);
            expect(logs[0].message).toEqual(RESULTS.THROWING_OBJECT);
        });

        it('should convert an error inside an object', async () =>
        {
            await logger.info(VALUES.NESTED_ERROR);

            const logs = driver.logs;

            expect(logs).toHaveLength(1);
            expect(logs[0].message).toEqual(RESULTS.NESTED_ERROR);
        });

        it('should mark a circular cause of an error inside an object', async () =>
        {
            await logger.info(VALUES.NESTED_ERROR_CIRCULAR_CAUSE);

            const logs = driver.logs;

            expect(logs).toHaveLength(1);
            expect(logs[0].message).toEqual(RESULTS.NESTED_ERROR_CIRCULAR_CAUSE);
        });

        it('should convert a map value', async () =>
        {
            await logger.info(VALUES.MAP);
            await logger.info(VALUES.NESTED_MAP);
            await logger.info(VALUES.CIRCULAR_MAP);

            const logs = driver.logs;

            expect(logs).toHaveLength(3);
            expect(logs[0].message).toEqual(RESULTS.MAP);
            expect(logs[1].message).toEqual(RESULTS.NESTED_MAP);
            expect(logs[2].message).toEqual(RESULTS.CIRCULAR_MAP);
        });

        it('should convert a set value', async () =>
        {
            await logger.info(VALUES.SET);
            await logger.info(VALUES.NESTED_SET);
            await logger.info(VALUES.CIRCULAR_SET);

            const logs = driver.logs;

            expect(logs).toHaveLength(3);
            expect(logs[0].message).toEqual(RESULTS.SET);
            expect(logs[1].message).toEqual(RESULTS.NESTED_SET);
            expect(logs[2].message).toEqual(RESULTS.CIRCULAR_SET);
        });

        it('should convert an object that serializes to undefined', async () =>
        {
            await logger.info(VALUES.UNDEFINED_OBJECT);

            const logs = driver.logs;

            expect(logs).toHaveLength(1);
            expect(logs[0].message).toEqual(RESULTS.UNDEFINED_OBJECT);
        });

        it('should convert only the origin and pathname of a URL value', async () =>
        {
            await logger.info(VALUES.URL);
            await logger.info(VALUES.URL_ARRAY);
            await logger.info(VALUES.URL_OBJECT);
            await logger.info(VALUES.URL_MAP);
            await logger.info(VALUES.URL_CAUSE);

            const logs = driver.logs;

            expect(logs).toHaveLength(5);
            expect(logs[0].message).toEqual(RESULTS.URL);
            expect(logs[1].message).toEqual(RESULTS.URL_ARRAY);
            expect(logs[2].message).toEqual(RESULTS.URL_OBJECT);
            expect(logs[3].message).toEqual(RESULTS.URL_MAP);
            expect(logs[4].message).toEqual(RESULTS.URL_CAUSE);
        });
    });

    describe.each(FAILURES.DRIVERS)('failures of a driver that %s', (_, failingDriver) =>
    {
        const log = FAILURES.LOST_LOG;

        let consoleError: MockInstance<typeof console.error>;

        beforeEach(() =>
        {
            consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        });

        afterEach(() =>
        {
            vi.restoreAllMocks();
        });

        it('should pass a log failure with the cause and the lost entry to the error handler', async () =>
        {
            const handleError = vi.fn<ErrorHandler>();
            const failingLogger = new Logger(failingDriver, FAILURES.SOURCE, handleError);

            await failingLogger.log(log);

            expect(handleError).toHaveBeenCalledOnce();
            expect(handleError.mock.calls[0]).toHaveLength(1);

            const [error] = handleError.mock.calls[0];

            expect(error).toBeInstanceOf(LogFailed);
            expect(error).toBeInstanceOf(LogError);
            expect(error.cause).toBe(FAILURES.DRIVER_ERROR);
            expect(error.log).toBe(log);
            expect(consoleError).not.toHaveBeenCalled();
        });

        it('should not expose the lost entry when the log failure is printed or serialized', async () =>
        {
            const handleError = vi.fn<ErrorHandler>();
            const failingLogger = new Logger(failingDriver, FAILURES.SOURCE, handleError);

            await failingLogger.log(log);

            const [error] = handleError.mock.calls[0];

            expect(error.message).toEqual(RESULTS.LOG_FAILED_MESSAGE);
            expect(inspect(error)).not.toContain(log.message);
            expect(JSON.stringify(error)).not.toContain(log.message);
        });

        it('should use the same error handler for child loggers', async () =>
        {
            const handleError = vi.fn<ErrorHandler>();
            const failingLogger = new Logger(failingDriver, FAILURES.SOURCE, handleError);
            const childLogger = failingLogger.for(FAILURES.CHILD_SOURCE);

            await childLogger.info(log.message);

            expect(handleError).toHaveBeenCalledOnce();

            const [error] = handleError.mock.calls[0];

            expect(error).toBeInstanceOf(LogFailed);
            expect(error).toBeInstanceOf(LogError);
            expect(error.cause).toBe(FAILURES.DRIVER_ERROR);
            expect(error.log).toMatchObject({ source: 'MyApp.Database', message: log.message });
        });

        it('should write only the failure to the console without an error handler', async () =>
        {
            const failingLogger = new Logger(failingDriver, FAILURES.SOURCE);

            await failingLogger.log(log);

            expect(consoleError).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(RESULTS.DRIVER_FAILURE));
            expect(consoleError).not.toHaveBeenCalledWith(expect.stringContaining(log.message));
        });

        it.each(FAILURES.HANDLERS)('should write only the failure to the console when the error handler %s', async (_, handleError) =>
        {
            const failingLogger = new Logger(failingDriver, FAILURES.SOURCE, handleError);

            await failingLogger.log(log);

            expect(consoleError).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(RESULTS.DRIVER_FAILURE));
            expect(consoleError).not.toHaveBeenCalledWith(expect.stringContaining(log.message));
        });

        it('should ignore a failing console', async () =>
        {
            consoleError.mockImplementation(() => { throw new Error('Console down'); });

            const failingLogger = new Logger(failingDriver, FAILURES.SOURCE);

            await expect(failingLogger.log(log)).resolves.toBeUndefined();
            expect(consoleError).toHaveBeenCalledOnce();
        });
    });
});
