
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

// Never answers. Like the real fetch, it only stops when its signal is aborted, and rejects with the reason.
function stubUnansweredFetch(): void
{
    const fetchUnanswered = (_: URL, options?: RequestInit) => new Promise<Response>((_, reject) =>
    {
        options?.signal?.addEventListener('abort', () => { reject(options.signal?.reason as Error); });
    });

    vi.stubGlobal('fetch', vi.fn(fetchUnanswered));
}

function restoreFetch(): void
{
    vi.unstubAllGlobals();
}

export { fetchDriver, restoreFetch, stubFailingFetch, stubFetch, stubUnansweredFetch };
