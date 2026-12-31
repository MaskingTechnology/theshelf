
export interface Driver
{
    get name(): string;
    get connected(): boolean;

    connect(): Promise<void>;
    disconnect(): Promise<void>;
    sendNotification(subscription: unknown, title: string, body: string, options?: unknown): Promise<void>;
}
