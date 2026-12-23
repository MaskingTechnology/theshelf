
import { vi } from 'vitest';

import Logger, { VoidDriver } from '@theshelf/logging';

export const logger = new Logger(new VoidDriver());

// Scoping returns the same logger, so its spies see the calls of the facade.
vi.spyOn(logger, 'for').mockReturnValue(logger);

export const debugSpy = vi.spyOn(logger, 'debug');
export const errorSpy = vi.spyOn(logger, 'error');
