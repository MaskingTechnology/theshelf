
import { vi } from 'vitest';

import { FetchDriver } from '../../src/index.js';

import { VALUES } from './values.fixture.js';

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

// Answers with a redirect. Like the real fetch, it returns the redirect itself only when following is turned off.
async function redirect(url: URL, options?: RequestInit): Promise<Response>
{
    const request = new Request(url, options);

    return request.redirect === 'manual'
        ? new Response(null, VALUES.REDIRECT_OPTIONS)
        : new Response(null, VALUES.RESPONSE_OPTIONS);
}

function stubFetch(): void
{
    vi.stubGlobal('fetch', vi.fn(echo));
}

function stubRedirectingFetch(): void
{
    vi.stubGlobal('fetch', vi.fn(redirect));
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

export { fetchDriver, restoreFetch, stubFailingFetch, stubFetch, stubRedirectingFetch, stubUnansweredFetch };
