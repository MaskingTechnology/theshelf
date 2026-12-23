
import type { RedirectMode } from '../../src/index.js';

const TEXT = 'hello';
const BYTES = Uint8Array.from([0, 104, 105, 255]);

function createFormData(): FormData
{
    const formData = new FormData();
    formData.set('name', TEXT);

    return formData;
}

function createStream(): ReadableStream
{
    return new Blob([TEXT]).stream();
}

function createCircularObject(): Record<string, unknown>
{
    const object: Record<string, unknown> = {};
    object.self = object;

    return object;
}

// Copies the errors of the real fetch: the reason is in the cause, which has a code for most network failures.
function createFetchError(message: string, code?: string): TypeError
{
    const cause = new Error(message);

    return new TypeError('fetch failed', { cause: code === undefined ? cause : Object.assign(cause, { code }) });
}

export const VALUES =
{
    URL: new URL('https://example.com/resource'),
    URL_WITH_QUERY: new URL('https://example.com/resource?name=value#fragment'),
    URL_WITH_USERNAME: new URL('https://user@example.com/resource'),
    URL_WITH_PASSWORD: new URL('https://:password@example.com/resource'),
    URL_WITH_HTTP: new URL('http://example.com/resource'),
    URLS_WITH_OTHER_PROTOCOL: [new URL('ftp://example.com/resource'), new URL('file:///resource'), new URL('data:text/plain,hello')],
    FETCH_ERRORS: {
        WITH_CODE: createFetchError('connect ECONNREFUSED 127.0.0.1:443', 'ECONNREFUSED'),
        WITHOUT_CODE: createFetchError('bad port')
    },
    DRIVER_ERROR: new Error('Driver failed'),
    ABORT_ERROR: new Error('Aborted'),
    CREDENTIALS_ERROR: new Error('Credentials not allowed in URL'),
    REDIRECT_ERROR: new Error('Redirect mode not supported: error'),
    PROTOCOL_ERROR: new Error('URL protocol must be http or https'),
    XML_CONTENT_TYPE_ERROR: new Error('Content type not allowed for a JSON body: application/xml'),
    LOG_MESSAGES: {
        get: { DEBUG: 'Getting', ERROR: 'Get' },
        post: { DEBUG: 'Posting', ERROR: 'Post' },
        put: { DEBUG: 'Putting', ERROR: 'Put' },
        patch: { DEBUG: 'Patching', ERROR: 'Patch' },
        delete: { DEBUG: 'Deleting', ERROR: 'Delete' },
        head: { DEBUG: 'Heading', ERROR: 'Head' }
    },
    TEXT,
    NOT_MAPPED_TEXT: 'Not mapped',
    OBJECT: { name: 'John Doe', tags: ['a', 'b'] },
    OBJECT_JSON: '{"name":"John Doe","tags":["a","b"]}',
    CONTENT_TYPES: {
        JSON: 'application/json',
        TEXT: 'text/plain;charset=UTF-8',
        MERGE_PATCH: 'application/merge-patch+json',
        XML: 'application/xml'
    },
    JSON_CONTENT_TYPES: ['application/json', 'application/json; charset=utf-8', 'Application/JSON', 'text/json', 'application/problem+json', 'application/vnd.api+json;version=1'],
    OTHER_CONTENT_TYPES: ['application/xml', 'text/plain', 'multipart/form-data', 'application/jsonp', 'application/json-seq', 'application/xml; type=application/json', 'application/json, application/xml', 'json', '+json', ''],
    CONTENT_TYPE_NAMES: ['Content-Type', 'content-type', 'CONTENT-TYPE'],
    HEADERS: { Accept: 'application/json' },
    PREPARED_HEADERS: { 'accept': 'application/json', 'content-type': 'application/json' },
    INVALID_HEADERS: { Authorization: 'secret\nvalue' },
    TIMEOUT: 10,
    LONG_TIMEOUT: 60_000,
    INVALID_TIMEOUT: -1,
    INVALID_REDIRECT: 'error' as RedirectMode,
    RESPONSE_OPTIONS: { status: 202, statusText: 'Accepted', headers: { ETag: '"123"' } },
    REDIRECT_OPTIONS: { status: 307, headers: { Location: 'https://other.example.com/resource' } },
    SEARCH_PARAMS: new URLSearchParams({ name: TEXT }),
    BLOB: new Blob([TEXT]),
    ARRAY_BUFFER: BYTES.buffer,
    TYPED_ARRAY: BYTES,
    BUFFER: Buffer.from(BYTES)
};

export const FACTORIES = { createCircularObject, createFormData, createStream };
