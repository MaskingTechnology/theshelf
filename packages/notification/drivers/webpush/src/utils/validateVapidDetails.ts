
import { getVapidHeaders } from 'web-push';

import { InvalidConfiguration } from '@theshelf/notification';

import type { VapidDetails } from '../definitions/types.js';

// The audience only has to be a valid origin; the headers are thrown away.
const VALIDATION_AUDIENCE = 'https://push.example.com';
const VALIDATION_ENCODING = 'aes128gcm';

export default function validateVapidDetails(vapidDetails: VapidDetails): void
{
    try
    {
        getVapidHeaders(VALIDATION_AUDIENCE, vapidDetails.subject, vapidDetails.publicKey, vapidDetails.privateKey, VALIDATION_ENCODING);
    }
    catch (error)
    {
        // The web-push message can contain the subject, so it is only kept as cause.
        throw new InvalidConfiguration(error);
    }
}
