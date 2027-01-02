
import { FAILURES } from './failures.fixture.js';

function dummy() { return; }

const stackError = new Error('Stack');

const messageError = new Error('Message');
messageError.stack = undefined;

const rootError = new Error('Root');
const middleError = new Error('Middle', { cause: rootError });
const nestedCauseError = new Error('Outer', { cause: middleError });

const valueCauseError = new Error('Outer', { cause: { code: 'REFUSED' } });

const firstInnerError = new Error('First');
const secondInnerError = new Error('Second', { cause: rootError });
const aggregateError = new AggregateError([firstInnerError, secondInnerError], 'Outer');

const circularError = new Error('Outer');
const circularCause = new Error('Inner', { cause: circularError });
circularError.cause = circularCause;

const circularObject: Record<string, unknown> = { a: 'text' };
circularObject.self = circularObject;

const circularArray: unknown[] = ['text'];
circularArray.push(circularArray);

const sharedObject = { a: 'text' };
const sharedArray = ['text'];

const circularMap = new Map<string, unknown>([['a', 'text']]);
circularMap.set('self', circularMap);

const circularSet = new Set<unknown>(['text']);
circularSet.add(circularSet);

const contextError = new Error('Context');
const errorContext = { error: contextError };
contextError.cause = errorContext;

const secretUrl = new URL('https://user:pw@example.com/path?token=secret#fragment');
const urlCauseError = new Error('Outer', { cause: secretUrl });

function returnUndefined() { return undefined; }

function throwError() { throw new Error('Not serializable'); }

export const VALUES =
{
    TEXT: 'text',
    NUMBER: 3.14,
    BOOLEAN: true,
    BIGINT: 1n,
    SYMBOL: Symbol('id'),
    FUNCTION: dummy,
    NULL: null,
    UNDEFINED: undefined,
    ARRAY: ['text', true, 3.14],
    NESTED_ARRAY: ['text', [true, [3.14]], { a: ['text'] }],
    EMPTY_ARRAY: [],
    OBJECT: { a: 'text', b: true, c: 3.14 },
    ERROR_STACK: stackError,
    ERROR_MESSAGE: messageError,
    ERROR_NESTED_CAUSE: nestedCauseError,
    ERROR_VALUE_CAUSE: valueCauseError,
    ERROR_AGGREGATE: aggregateError,
    ERROR_CIRCULAR_CAUSE: circularError,
    CIRCULAR_OBJECT: circularObject,
    CIRCULAR_ARRAY: circularArray,
    REPEATED_OBJECT: { first: sharedObject, second: sharedObject },
    REPEATED_ARRAY: [sharedArray, sharedArray],
    NESTED_BIGINT: { id: 1n },
    THROWING_OBJECT: { toJSON: throwError },
    NESTED_ERROR: { error: nestedCauseError, id: 1 },
    NESTED_ERROR_CIRCULAR_CAUSE: errorContext,
    MAP: new Map<unknown, unknown>([['a', 1], ['b', { c: true }]]),
    NESTED_MAP: { map: new Map([['a', messageError]]), id: 1 },
    CIRCULAR_MAP: circularMap,
    SET: new Set([1, 'text']),
    NESTED_SET: { set: new Set([messageError]), id: 1 },
    CIRCULAR_SET: circularSet,
    UNDEFINED_OBJECT: { toJSON: returnUndefined },
    URL: secretUrl,
    URL_ARRAY: ['text', secretUrl],
    URL_OBJECT: { url: secretUrl, nested: { urls: [secretUrl] } },
    URL_MAP: new Map([['url', secretUrl]]),
    URL_CAUSE: urlCauseError,
    ARGUMENTS: ['Read file', 'hello.txt', 'failed with error', stackError]
} as const;

export const RESULTS =
{
    TEXT: 'text',
    NUMBER: '3.14',
    BOOLEAN: 'true',
    BIGINT: '1',
    SYMBOL: 'Symbol(id)',
    FUNCTION: 'function',
    NULL: 'null',
    UNDEFINED: 'undefined',
    ARRAY: 'text true 3.14',
    NESTED_ARRAY: 'text true 3.14 {"a":["text"]}',
    EMPTY_ARRAY: '',
    OBJECT: '{"a":"text","b":true,"c":3.14}',
    ERROR_STACK: stackError.stack,
    ERROR_MESSAGE: messageError.message,
    ERROR_NESTED_CAUSE: `${nestedCauseError.stack}\nCaused by: ${middleError.stack}\nCaused by: ${rootError.stack}`,
    ERROR_VALUE_CAUSE: `${valueCauseError.stack}\nCaused by: {"code":"REFUSED"}`,
    ERROR_AGGREGATE: `${aggregateError.stack}\nInner error: ${firstInnerError.stack}\nInner error: ${secondInnerError.stack}\nCaused by: ${rootError.stack}`,
    ERROR_CIRCULAR_CAUSE: `${circularError.stack}\nCaused by: ${circularCause.stack}\nCaused by: [Circular]`,
    CIRCULAR_OBJECT: '{"a":"text","self":"[Circular]"}',
    CIRCULAR_ARRAY: 'text [Circular]',
    REPEATED_OBJECT: '{"first":{"a":"text"},"second":{"a":"text"}}',
    REPEATED_ARRAY: 'text text',
    NESTED_BIGINT: '{"id":"1"}',
    THROWING_OBJECT: '[Unserializable]',
    NESTED_ERROR: JSON.stringify({ error: `${nestedCauseError.stack}\nCaused by: ${middleError.stack}\nCaused by: ${rootError.stack}`, id: 1 }),
    NESTED_ERROR_CIRCULAR_CAUSE: JSON.stringify({ error: `${contextError.stack}\nCaused by: [Circular]` }),
    MAP: '[["a",1],["b",{"c":true}]]',
    NESTED_MAP: '{"map":[["a","Message"]],"id":1}',
    CIRCULAR_MAP: '[["a","text"],["self","[Circular]"]]',
    SET: '[1,"text"]',
    NESTED_SET: '{"set":["Message"],"id":1}',
    CIRCULAR_SET: '["text","[Circular]"]',
    UNDEFINED_OBJECT: 'undefined',
    URL: 'https://example.com/path',
    URL_ARRAY: 'text https://example.com/path',
    URL_OBJECT: '{"url":"https://example.com/path","nested":{"urls":["https://example.com/path"]}}',
    URL_MAP: '[["url","https://example.com/path"]]',
    URL_CAUSE: `${urlCauseError.stack}\nCaused by: https://example.com/path`,
    ARGUMENTS: `Read file hello.txt failed with error ${stackError.stack}`,
    LOG_FAILED_MESSAGE: 'Logging failed',
    DRIVER_FAILURE: `[ERROR][${FAILURES.SOURCE}] Logging driver failed with error ${FAILURES.DRIVER_ERROR.stack?.replaceAll('\n', '\n    ')}`
};
