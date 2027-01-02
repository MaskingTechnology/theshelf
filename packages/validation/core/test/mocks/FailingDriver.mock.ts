
import type { Driver, ValidationResult } from '../../src/index.js';

export class FailingDriverMock implements Driver
{
    readonly #error: Error;

    constructor(error: Error)
    {
        this.#error = error;
    }

    get name(): string { return FailingDriverMock.name; }

    validate(): ValidationResult
    {
        throw this.#error;
    }
}
