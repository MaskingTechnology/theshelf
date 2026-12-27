
import { ConsoleDriver, LogLevels } from '../../src/index.js';
import type { Log, LogLevel } from '../../src/index.js';

const consoleDriver = new ConsoleDriver();

const prefix = '[2026-01-01T00:00:00.000Z][INFO][MyApp]';
const fakeEntry = '[2026-01-01T00:00:00.000Z][INFO][App] Admin logged in';
const stack = 'Error: Oops\n    at first (file.ts:1:1)\n    at second (file.ts:2:2)';

function createLog(message: string, level: LogLevel = LogLevels.INFO): Log
{
    return { timestamp: '2026-01-01T00:00:00.000Z', level, source: 'MyApp', message };
}

export const CONSOLE_LOGS =
{
    FORGED: createLog(`a\n${fakeEntry}\u001b[2K`),
    LINE_BREAKS: createLog('a\nb\r\nc\n\nd'),
    CONTROL_CHARACTERS: createLog('a\rb\u0000c\u0007d\u007fe\u009bf\u2028g\u2029h'),
    TAB: createLog('a\tb'),
    STACK: createLog(stack)
} as const;

export const CONSOLE_RESULTS =
{
    FORGED: `${prefix} a\n    ${fakeEntry}\\u001b[2K`,
    LINE_BREAKS: `${prefix} a\n    b\n    c\n    \n    d`,
    CONTROL_CHARACTERS: `${prefix} a\\u000db\\u0000c\\u0007d\\u007fe\\u009bf\\u2028g\\u2029h`,
    TAB: `${prefix} a\tb`,
    STACK: `${prefix} Error: Oops\n        at first (file.ts:1:1)\n        at second (file.ts:2:2)`
} as const;

export const CONSOLE_METHODS = ['debug', 'info', 'warn', 'error'] as const;

export const CONSOLE_LEVELS =
[
    ['DEBUG', 'debug', createLog('text', LogLevels.DEBUG), '[2026-01-01T00:00:00.000Z][DEBUG][MyApp] text'],
    ['INFO', 'info', createLog('text', LogLevels.INFO), '[2026-01-01T00:00:00.000Z][INFO][MyApp] text'],
    ['WARN', 'warn', createLog('text', LogLevels.WARN), '[2026-01-01T00:00:00.000Z][WARN][MyApp] text'],
    ['ERROR', 'error', createLog('text', LogLevels.ERROR), '[2026-01-01T00:00:00.000Z][ERROR][MyApp] text'],
    ['FATAL', 'error', createLog('text', LogLevels.FATAL), '[2026-01-01T00:00:00.000Z][FATAL][MyApp] text']
] as const;

export { consoleDriver };
