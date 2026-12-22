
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

export const VALUES =
{
    URL: 'https://example.com/resource',
    TEXT,
    BYTES,
    JSON: '{"a":1}',
    OBJECT: { name: 'John Doe', tags: ['a', 'b'] },
    OBJECT_JSON: '{"name":"John Doe","tags":["a","b"]}',
    SEARCH_PARAMS: new URLSearchParams({ name: 'John Doe', city: 'Paris' }),
    SEARCH_PARAMS_TEXT: 'name=John+Doe&city=Paris',
    BLOB: new Blob([TEXT]),
    ARRAY_BUFFER: Uint8Array.from(BYTES).buffer,
    TYPED_ARRAY: Uint8Array.from(BYTES),
    BUFFER: Buffer.from(BYTES)
};

export const FACTORIES = { createFormData, createStream };
