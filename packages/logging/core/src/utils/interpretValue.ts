
type Replacer = (this: unknown, key: string, value: unknown) => unknown;

const CIRCULAR = '[Circular]';
const UNSERIALIZABLE = '[Unserializable]';

export default function interpretValue(value: unknown, ancestors: unknown[] = []): string
{
    switch (typeof value)
    {
        case 'string': return value;
        case 'object': return interpretObject(value, ancestors);
        case 'undefined': return 'undefined';
        case 'function': return 'function';
        default: return String(value);
    }
}

function interpretObject(object: unknown, ancestors: unknown[]): string
{
    if (object === null)
    {
        return 'null';
    }

    // Logging must never break the operation around it, while reading an object can run code that throws.
    try
    {
        if (Array.isArray(object))
        {
            return interpretArray(object, ancestors);
        }

        if (object instanceof Error)
        {
            return interpretError(object, ancestors);
        }

        return JSON.stringify(object, createReplacer());
    }
    catch
    {
        return UNSERIALIZABLE;
    }
}

function interpretArray(array: unknown[], ancestors: unknown[]): string
{
    if (ancestors.includes(array))
    {
        return CIRCULAR;
    }

    const path = [...ancestors, array];

    return array.map(value => interpretValue(value, path)).join(' ');
}

function interpretError(error: Error, ancestors: unknown[]): string
{
    if (ancestors.includes(error))
    {
        return CIRCULAR;
    }

    const path = [...ancestors, error];
    const lines = [error.stack ?? error.message];

    if (error.cause !== undefined)
    {
        lines.push(`Caused by: ${interpretValue(error.cause, path)}`);
    }

    if (error instanceof AggregateError)
    {
        const errors: unknown[] = error.errors;

        lines.push(...errors.map(inner => `Inner error: ${interpretValue(inner, path)}`));
    }

    return lines.join('\n');
}

function createReplacer(): Replacer
{
    const ancestors: unknown[] = [];

    return function (key: string, value: unknown): unknown
    {
        if (typeof value === 'bigint')
        {
            return value.toString();
        }

        if (typeof value !== 'object' || value === null)
        {
            return value;
        }

        // Only the ancestors are kept, because a repeated reference is not necessarily circular.
        // The holder of the value (this) is its direct parent, so everything after it is a finished branch.
        while (ancestors.length > 0 && ancestors.at(-1) !== this)
        {
            ancestors.pop();
        }

        if (ancestors.includes(value))
        {
            return CIRCULAR;
        }

        ancestors.push(value);

        return value;
    };
}
