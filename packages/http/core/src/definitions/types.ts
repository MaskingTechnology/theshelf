
import type { RedirectMode } from './constants.js';

export type RequestBody = string | FormData | URLSearchParams | Blob | ArrayBuffer | ArrayBufferView<ArrayBuffer> | ReadableStream;

export type RequestOptions = {
    readonly headers?: Record<string, string>;
    readonly timeout?: number;
    readonly redirect?: RedirectMode;
};

export type PreparedRequest = {
    readonly body?: RequestBody;
    readonly headers?: Record<string, string>;
    readonly signal?: AbortSignal;
    readonly redirect?: RedirectMode;
};
