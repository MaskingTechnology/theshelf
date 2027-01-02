
import ValidationError from './ValidationError.js';

export default class UnknownValidator extends ValidationError
{
    constructor(field: string)
    {
        super(`Unknown validator for field: ${field}`);
    }
}
