
import type { PreparedRequest } from './types.js';

export interface Driver
{
    get name(): string;
    
    get(url: URL, request: PreparedRequest): Promise<Response>;

    post(url: URL, request: PreparedRequest): Promise<Response>;

    put(url: URL, request: PreparedRequest): Promise<Response>;

    patch(url: URL, request: PreparedRequest): Promise<Response>;

    delete(url: URL, request: PreparedRequest): Promise<Response>;

    head(url: URL, request: PreparedRequest): Promise<Response>;
}
