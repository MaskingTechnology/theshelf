
import { LogLevels } from '../../src/index.js';
import type { LogLevel } from '../../src/index.js';

// Applications look up a level by a configured name, where the cast hides that the name may not exist.
function findLevel(name?: string): LogLevel
{
    return LogLevels[name as keyof typeof LogLevels];
}

export const INVALID_LEVELS =
[
    ['an unknown level', 5 as LogLevel],
    ['the level of an unknown name', findLevel('VERBOSE')],
    ['the level of a lowercase name', findLevel('error')],
    ['the level of a missing name', findLevel()]
] as const;
