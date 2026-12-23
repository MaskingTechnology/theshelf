
import type { RequestBody } from './types.js';

export interface Driver
{
    get name(): string;
    
    get(url: URL, headers?: Record<string, string>): Promise<Response>;

    post(url: URL, body: RequestBody | undefined, headers?: Record<string, string>): Promise<Response>;

    put(url: URL, body: RequestBody | undefined, headers?: Record<string, string>): Promise<Response>;

    patch(url: URL, body: RequestBody | undefined, headers?: Record<string, string>): Promise<Response>;

    delete(url: URL, headers?: Record<string, string>): Promise<Response>;

    head(url: URL, headers?: Record<string, string>): Promise<Response>;
}
