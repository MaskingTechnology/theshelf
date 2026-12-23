
export type RequestBody = string | FormData | URLSearchParams | Blob | ArrayBuffer | ArrayBufferView<ArrayBuffer> | ReadableStream;

export type RequestOptions = {
    readonly headers?: Record<string, string>;
    readonly timeout?: number;
};

export type PreparedRequest = {
    readonly body?: RequestBody;
    readonly headers?: Record<string, string>;
    readonly signal?: AbortSignal;
};
