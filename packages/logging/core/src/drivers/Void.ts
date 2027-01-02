
import type { Driver } from '../definitions/interfaces.js';

export default class Void implements Driver
{
    async log(): Promise<void>
    {
        return;
    }
}
