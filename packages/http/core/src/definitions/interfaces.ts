
import type { RequestBody } from './types.js';

export interface Driver
{
    get name(): string;
    
    get(url: string, headers?: Record<string, string>): Promise<Response>;

    post(url: string, body: RequestBody | undefined, headers?: Record<string, string>): Promise<Response>;

    put(url: string, body: RequestBody | undefined, headers?: Record<string, string>): Promise<Response>;

    patch(url: string, body: RequestBody | undefined, headers?: Record<string, string>): Promise<Response>;

    delete(url: string, headers?: Record<string, string>): Promise<Response>;

    head(url: string, headers?: Record<string, string>): Promise<Response>;
}
