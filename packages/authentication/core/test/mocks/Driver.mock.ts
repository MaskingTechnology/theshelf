
import { setTimeout } from 'node:timers/promises';

import type { Driver, LoginRequest, Session } from '../../src/index.js';

type Call = {
    name: string;
    args: unknown[];
};

export class DriverMock implements Driver
{
    readonly #loginRequest: LoginRequest;
    readonly #session: Session;
    readonly #refreshedSession: Session;

    #calls: Call[] = [];
    #connected = false;
    #connectDelay?: number;
    #error?: Error;

    constructor(loginRequest: LoginRequest, session: Session, refreshedSession: Session)
    {
        this.#loginRequest = loginRequest;
        this.#session = session;
        this.#refreshedSession = refreshedSession;
    }

    get name(): string { return DriverMock.name; }

    get connected(): boolean { return this.#connected; }

    get calls(): Call[] { return this.#calls; }

    async connect(): Promise<void>
    {
        if (this.#connectDelay !== undefined)
        {
            await setTimeout(this.#connectDelay);
        }

        this.#register('connect');

        this.#connected = true;
    }

    async disconnect(): Promise<void>
    {
        this.#register('disconnect');

        this.#connected = false;
    }

    async getLoginUrl(origin: string): Promise<LoginRequest>
    {
        this.#register('getLoginUrl', origin);

        return this.#loginRequest;
    }

    async login(origin: string, data: Record<string, unknown>, loginKey: string | undefined): Promise<Session>
    {
        this.#register('login', origin, data, loginKey);

        return this.#session;
    }

    async refresh(session: Session): Promise<Session>
    {
        this.#register('refresh', session);

        return this.#refreshedSession;
    }

    async logout(session: Session): Promise<void>
    {
        this.#register('logout', session);
    }

    delayConnect(duration: number): void
    {
        this.#connectDelay = duration;
    }

    fail(error: Error): void
    {
        this.#error = error;
    }

    reset(connected: boolean): void
    {
        this.#calls = [];
        this.#connected = connected;
        this.#connectDelay = undefined;
        this.#error = undefined;
    }

    #register(name: string, ...args: unknown[]): void
    {
        this.#calls.push({ name, args });

        if (this.#error !== undefined)
        {
            throw this.#error;
        }
    }
}
