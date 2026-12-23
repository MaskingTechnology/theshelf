
import { RedirectModes } from '../definitions/constants.js';
import type { RedirectMode } from '../definitions/constants.js';
import RequestFailed from '../errors/RequestFailed.js';

const REDIRECT_MODES = Object.values(RedirectModes);

export default function validateRedirect(redirect?: RedirectMode): void
{
    if (redirect === undefined) return;

    if (REDIRECT_MODES.includes(redirect) === false)
    {
        throw new RequestFailed(undefined, { cause: new Error(`Redirect mode not supported: ${redirect}`) });
    }
}
