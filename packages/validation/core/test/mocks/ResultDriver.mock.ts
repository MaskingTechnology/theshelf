
import type { Driver, ValidationResult, ValidationSchema } from '../../src/index.js';

type Call = {
    data: unknown;
    schema: unknown;
};

export class ResultDriverMock implements Driver
{
    readonly #result: ValidationResult;

    #calls: Call[] = [];

    constructor(result: ValidationResult)
    {
        this.#result = result;
    }

    get name(): string { return ResultDriverMock.name; }

    get calls(): Call[] { return this.#calls; }

    validate<T>(data: unknown, schema: ValidationSchema<T>): ValidationResult
    {
        this.#calls.push({ data, schema });

        return this.#result;
    }

    reset(): void
    {
        this.#calls = [];
    }
}
