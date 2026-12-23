
const TEXT = 'hello';
const BYTES = [0, 104, 105, 255];

function createFormData(): FormData
{
    const formData = new FormData();
    formData.set('name', 'John Doe');
    formData.set('file', new Blob([TEXT]), 'hello.txt');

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
    FETCH_ERRORS: {
        REFUSED: createFetchError('connect ECONNREFUSED 127.0.0.1:443', 'ECONNREFUSED'),
        NOT_FOUND: createFetchError('getaddrinfo ENOTFOUND example.com', 'ENOTFOUND'),
        SOCKET: createFetchError('other side closed', 'UND_ERR_SOCKET'),
        WITHOUT_CODE: createFetchError('bad port')
    },
    LOG_MESSAGES: {
        get: { DEBUG: 'Getting', ERROR: 'Get' },
        post: { DEBUG: 'Posting', ERROR: 'Post' },
        put: { DEBUG: 'Putting', ERROR: 'Put' },
        patch: { DEBUG: 'Patching', ERROR: 'Patch' },
        delete: { DEBUG: 'Deleting', ERROR: 'Delete' },
        head: { DEBUG: 'Heading', ERROR: 'Head' }
    },
    TEXT,
    BYTES,
    JSON: '{"a":1}',
    OBJECT: { name: 'John Doe', tags: ['a', 'b'] },
    OBJECT_JSON: '{"name":"John Doe","tags":["a","b"]}',
    CONTENT_TYPES: {
        JSON: 'application/json',
        TEXT: 'text/plain;charset=UTF-8',
        FORM_DATA: 'multipart/form-data; boundary=',
        SEARCH_PARAMS: 'application/x-www-form-urlencoded;charset=UTF-8',
        MERGE_PATCH: 'application/merge-patch+json'
    },
    CONTENT_TYPE_NAMES: ['Content-Type', 'content-type', 'CONTENT-TYPE'],
    HEADERS: { Accept: 'application/json' },
    INVALID_HEADERS: { Authorization: 'secret\nvalue' },
    RESPONSE_OPTIONS: { status: 202, statusText: 'Accepted', headers: { ETag: '"123"' } },
    SEARCH_PARAMS: new URLSearchParams({ name: 'John Doe', city: 'Paris' }),
    SEARCH_PARAMS_TEXT: 'name=John+Doe&city=Paris',
    BLOB: new Blob([TEXT]),
    ARRAY_BUFFER: Uint8Array.from(BYTES).buffer,
    TYPED_ARRAY: Uint8Array.from(BYTES),
    BUFFER: Buffer.from(BYTES)
};

export const FACTORIES = { createCircularObject, createFormData, createStream };
