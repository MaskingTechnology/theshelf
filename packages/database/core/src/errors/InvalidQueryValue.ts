
import DatabaseError from './DatabaseError.js';

export default class InvalidQueryValue extends DatabaseError
{
    constructor(operator: string)
    {
        super(`Query operator ${operator} requires a string value`);
    }
}
