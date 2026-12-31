
import { InvalidSubscription } from '@theshelf/notification';

import isAllowedHost from './isAllowedHost.js';

const REQUIRED_PROTOCOL = 'https:';

export default function validateEndpoint(endpoint: unknown, allowedHosts?: string[]): void
{
    const url = typeof endpoint === 'string' ? URL.parse(endpoint) ?? undefined : undefined;

    if (url === undefined || url.protocol !== REQUIRED_PROTOCOL)
    {
        throw new InvalidSubscription('endpoint is not an https URL');
    }

    if (isAllowedHost(url.hostname, allowedHosts) === false)
    {
        throw new InvalidSubscription('endpoint host is not allowed');
    }
}
