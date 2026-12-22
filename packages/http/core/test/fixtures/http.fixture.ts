
import { vi } from 'vitest';

import Http, { FetchDriver } from '../../src/index.js';

const driver = new FetchDriver();
const http = new Http(driver);

// Encodes the body with a real Request and echoes it, so the response shows what would be sent.
async function echo(url: string, options?: RequestInit): Promise<Response>
{
    const request = new Request(url, options);

    const headers = {
        'X-Method': request.method,
        'Content-Type': request.headers.get('Content-Type') ?? ''
    };

    return new Response(request.body, { headers });
}

function stubFetch(): void
{
    vi.stubGlobal('fetch', vi.fn(echo));
}

function restoreFetch(): void
{
    vi.unstubAllGlobals();
}

export { http, restoreFetch, stubFetch };
