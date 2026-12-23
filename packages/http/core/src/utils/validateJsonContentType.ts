
import RequestFailed from '../errors/RequestFailed.js';

// Matches application/json, text/json and types with the +json suffix, such as application/problem+json.
const JSON_CONTENT_TYPE_PATTERN = /^(?:(?:application|text)\/json|[^\s/;,]+\/[^\s/;,]+\+json)$/i;

export default function validateJsonContentType(contentType: string): void
{
    const [type] = contentType.split(';');

    if (JSON_CONTENT_TYPE_PATTERN.test(type.trim()) === false)
    {
        throw new RequestFailed(undefined, { cause: new Error(`Content type not allowed for a JSON body: ${contentType}`) });
    }
}
