
import type { LoginRequest, Session } from './types.js';

export interface Driver
{
    get name(): string;
    
    get connected(): boolean;

    connect(): Promise<void>;

    disconnect(): Promise<void>;

    getLoginUrl(origin: string): Promise<LoginRequest>;

    login(origin: string, data: Record<string, unknown>, loginKey: string | undefined): Promise<Session>;

    refresh(session: Session): Promise<Session>;

    logout(session: Session): Promise<void>;
}
