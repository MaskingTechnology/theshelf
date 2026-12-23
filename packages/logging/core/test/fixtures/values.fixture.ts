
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

function throwError() { throw new Error('Not serializable'); }

export const VALUES =
{
    TEXT: 'text',
    NUMBER: 3.14,
    BOOLEAN: true,
    FUNCTION: dummy,
    NULL: null,
    UNDEFINED: undefined,
    ARRAY: ['text', true, 3.14],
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
    THROWING_OBJECT: { toJSON: throwError }
} as const;

export const RESULTS =
{
    TEXT: 'text',
    NUMBER: '3.14',
    BOOLEAN: 'true',
    FUNCTION: 'function',
    NULL: 'null',
    UNDEFINED: 'undefined',
    ARRAY: 'text true 3.14',
    OBJECT: JSON.stringify(VALUES.OBJECT),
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
    THROWING_OBJECT: '[Unserializable]'
};
