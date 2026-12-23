
import { vi } from 'vitest';

import { FetchDriver } from '../../src/index.js';

const fetchDriver = new FetchDriver();

// Builds a real Request and echoes it, so the response shows what would be sent.
async function echo(url: URL, options?: RequestInit): Promise<Response>
{
    const request = new Request(url, options);

    const headers = {
        'X-Method': request.method,
        'X-URL': request.url,
        'Accept': request.headers.get('Accept') ?? '',
        'Content-Type': request.headers.get('Content-Type') ?? ''
    };

    return new Response(request.body, { headers });
}

function stubFetch(): void
{
    vi.stubGlobal('fetch', vi.fn(echo));
}

function stubFailingFetch(error: Error): void
{
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(error));
}

function restoreFetch(): void
{
    vi.unstubAllGlobals();
}

export { fetchDriver, restoreFetch, stubFailingFetch, stubFetch };
