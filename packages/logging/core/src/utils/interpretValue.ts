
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

    if (ancestors.includes(object))
    {
        return CIRCULAR;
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

        return stringifyObject(object, ancestors);
    }
    catch
    {
        return UNSERIALIZABLE;
    }
}

function interpretArray(array: unknown[], ancestors: unknown[]): string
{
    const path = [...ancestors, array];

    return array.map(value => interpretValue(value, path)).join(' ');
}

function interpretError(error: Error, ancestors: unknown[]): string
{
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

function stringifyObject(object: unknown, ancestors: unknown[]): string
{
    // The result is undefined when a toJSON method returns undefined, which the type does not tell.
    const result = JSON.stringify(object, createReplacer(ancestors)) as string | undefined;

    return result ?? 'undefined';
}

function createReplacer(outerAncestors: unknown[]): Replacer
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

        const path = [...outerAncestors, ...ancestors];

        if (path.includes(value))
        {
            return CIRCULAR;
        }

        if (value instanceof Error)
        {
            return interpretValue(value, path);
        }

        ancestors.push(value);

        if (value instanceof Map || value instanceof Set)
        {
            // The array replaces the collection as the holder of its values, so both are ancestors.
            const values: unknown[] = Array.from(value);

            ancestors.push(values);

            return values;
        }

        return value;
    };
}
