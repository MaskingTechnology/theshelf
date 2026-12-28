
import type { ValidationSchema } from '../../src/index.js';
import { InvalidSchema, ValidationResult } from '../../src/index.js';

type Person = {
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

export const VALUES =
{
    DATA: { name: 'secret-name' } as Person,

    SCHEMA,

    RESULT: new ValidationResult(true, new Map([['name', 'Invalid name']])),

    ERROR: new InvalidSchema('name', 'pattern'),

    LOG_SOURCES:
    {
        RESULT: 'Unknown.Validator.ResultDriverMock',
        FAILING: 'Unknown.Validator.FailingDriverMock'
    }
};
