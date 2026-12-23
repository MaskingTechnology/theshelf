
import RequestFailed from '../errors/RequestFailed.js';

const PROTOCOLS = ['http:', 'https:'];

export default function validateUrl(url: URL): void
{
    if (PROTOCOLS.includes(url.protocol) === false)
    {
        throw new RequestFailed(undefined, { cause: new Error('URL protocol must be http or https') });
    }

    if (url.username !== '' || url.password !== '')
    {
        throw new RequestFailed(undefined, { cause: new Error('Credentials not allowed in URL') });
    }
}
