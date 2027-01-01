
export type Notification<TData = Record<string, unknown>> = {
    readonly title: string;
    readonly body: string;
    readonly targetUrl?: string;
    readonly data?: TData;
};
