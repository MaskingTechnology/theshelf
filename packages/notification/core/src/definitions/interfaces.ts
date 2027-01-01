
import type { Notification } from './types.js';

export interface Driver
{
    get name(): string;
    get connected(): boolean;

    connect(): Promise<void>;
    disconnect(): Promise<void>;
    sendNotification(subscription: unknown, notification: Notification<unknown>, options?: unknown): Promise<void>;
}
