
import type { ValidationSchema } from '../../src/index.js';
import { InvalidSchema, ValidationResult } from '../../src/index.js';

export type Person = {
    name: string;
};

const SCHEMA: ValidationSchema<Person> =
{
    name: {
        message: 'Invalid name',
        required: true,
        STRING: {
            pattern: '^[a-z]+$'
        }
    }
};

const UNKNOWN_DATA: unknown = { name: 'secret-name' };

export const VALUES =
{
    DATA: { name: 'secret-name' } as Person,

    UNKNOWN_DATA,

    SCHEMA,

    RESULT: new ValidationResult(true, new Map([['name', 'Invalid name']])),

    ERROR: new InvalidSchema('name', 'pattern'),

    LOG_SOURCES:
    {
        RESULT: 'Unknown.Validator.ResultDriverMock',
        FAILING: 'Unknown.Validator.FailingDriverMock'
    }
};
