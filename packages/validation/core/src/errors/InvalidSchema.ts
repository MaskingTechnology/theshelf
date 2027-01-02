
import ValidationError from './ValidationError.js';

export default class InvalidSchema extends ValidationError
{
    constructor(field: string, constraint: string)
    {
        super(`Invalid ${constraint} in schema of field: ${field}`);
    }
}
