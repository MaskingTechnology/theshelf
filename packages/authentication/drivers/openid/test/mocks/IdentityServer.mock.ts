
import crypto from 'node:crypto';
import http from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

type Client = {
    id: string;
    secret: string;
};

type UserInfo = Record<string, unknown> & { sub: string };

type Result = {
    status: number;
    body?: Record<string, unknown>;
};

const HOST = '127.0.0.1';
const KEY_SIZE = 2048;
const MILLISECONDS_PER_SECOND = 1_000;

// Minimal identity provider that validates what it receives,
// so the driver is tested including its OpenID client.
export class IdentityServerMock
{
    readonly #client: Client;
    readonly #userInfo: UserInfo;
    readonly #tokenLifetime: number;
    readonly #privateKey = crypto.generateKeyPairSync('rsa', { modulusLength: KEY_SIZE }).privateKey;
    readonly #server = http.createServer((request, response) => this.#handle(request, response));
    readonly #requests = new Map<string, URLSearchParams>();
    readonly #codes = new Map<string, URLSearchParams>();
    readonly #accessTokens = new Set<string>();
    readonly #refreshTokens = new Set<string>();

    #issuer = '';
    #nonce?: string;
    #subject?: string;
    #idTokenLifetime?: number;
    #claims: Record<string, unknown> = {};
    #supportsPushedRequests = true;
    #issuesRefreshTokens = true;
    #issuesIdTokens = true;
    #issuesExpiration = true;
    #acceptsRevocations = true;
    #acceptsUserInfoRequests = true;
    #revokedTokens: string[] = [];
    #pushedRequestInterruption?: () => Promise<void>;

    constructor(client: Client, userInfo: UserInfo, tokenLifetime: number)
    {
        this.#client = client;
        this.#userInfo = userInfo;
        this.#tokenLifetime = tokenLifetime;
    }

    get issuer(): string { return this.#issuer; }

    get revokedTokens(): string[] { return this.#revokedTokens; }

    async start(): Promise<void>
    {
        await new Promise<void>(resolve => { this.#server.listen(0, HOST, resolve); });

        const { port } = this.#server.address() as AddressInfo;

        this.#issuer = `http://${HOST}:${port}`;
    }

    async stop(): Promise<void>
    {
        await new Promise(resolve =>
        {
            this.#server.close(resolve);
            this.#server.closeAllConnections();
        });
    }

    reset(): void
    {
        this.#requests.clear();
        this.#codes.clear();
        this.#accessTokens.clear();
        this.#refreshTokens.clear();

        this.#nonce = undefined;
        this.#subject = undefined;
        this.#idTokenLifetime = undefined;
        this.#claims = {};
        this.#supportsPushedRequests = true;
        this.#issuesRefreshTokens = true;
        this.#issuesIdTokens = true;
        this.#issuesExpiration = true;
        this.#acceptsRevocations = true;
        this.#acceptsUserInfoRequests = true;
        this.#revokedTokens = [];
        this.#pushedRequestInterruption = undefined;
    }

    overrideNonce(nonce: string): void
    {
        this.#nonce = nonce;
    }

    overrideSubject(subject: string): void
    {
        this.#subject = subject;
    }

    overrideIdTokenLifetime(lifetime: number): void
    {
        this.#idTokenLifetime = lifetime;
    }

    overrideUserInfo(claims: Record<string, unknown>): void
    {
        this.#claims = claims;
    }

    disablePushedRequests(): void
    {
        this.#supportsPushedRequests = false;
    }

    // Runs the action while the driver waits for the response
    interruptPushedRequests(action: () => Promise<void>): void
    {
        this.#pushedRequestInterruption = action;
    }

    withholdRefreshTokens(): void
    {
        this.#issuesRefreshTokens = false;
    }

    withholdIdTokens(): void
    {
        this.#issuesIdTokens = false;
    }

    withholdExpiration(): void
    {
        this.#issuesExpiration = false;
    }

    rejectRevocations(): void
    {
        this.#acceptsRevocations = false;
    }

    rejectUserInfoRequests(): void
    {
        this.#acceptsUserInfoRequests = false;
    }

    getLoginRequest(loginUrl: string): Record<string, string>
    {
        return Object.fromEntries(this.#getRequest(loginUrl));
    }

    // Represents the user logging in, and gives the data sent to the redirect URL
    authorize(loginUrl: string): Record<string, string>
    {
        const request = this.#getRequest(loginUrl);
        const code = crypto.randomUUID();

        this.#codes.set(code, request);

        return { code, state: request.get('state') ?? '' };
    }

    // Represents the user cancelling the login, and gives the data sent to the redirect URL
    deny(loginUrl: string): Record<string, string>
    {
        const request = this.#getRequest(loginUrl);

        return { error: 'access_denied', state: request.get('state') ?? '' };
    }

    #getRequest(loginUrl: string): URLSearchParams
    {
        const parameters = new URL(loginUrl).searchParams;
        const request = this.#supportsPushedRequests === true ? this.#requests.get(parameters.get('request_uri') ?? '') : parameters;

        if (request?.get('client_id') !== this.#client.id)
        {
            throw new Error('Unknown login request');
        }

        return request;
    }

    async #handle(request: IncomingMessage, response: ServerResponse): Promise<void>
    {
        const chunks: Buffer[] = [];

        for await (const chunk of request)
        {
            chunks.push(chunk);
        }

        if (request.url === '/par')
        {
            await this.#pushedRequestInterruption?.();
        }

        const parameters = new URLSearchParams(Buffer.concat(chunks).toString());
        const { status, body } = this.#route(request, parameters);

        response.writeHead(status, { 'content-type': 'application/json' });
        response.end(body === undefined ? undefined : JSON.stringify(body));
    }

    #route(request: IncomingMessage, parameters: URLSearchParams): Result
    {
        switch (request.url)
        {
            case '/.well-known/openid-configuration': return this.#discover();
            case '/userinfo': return this.#getUserInfo(request);
        }

        if (parameters.get('client_id') !== this.#client.id || parameters.get('client_secret') !== this.#client.secret)
        {
            return { status: 401, body: { error: 'invalid_client' } };
        }

        switch (request.url)
        {
            case '/par': return this.#pushRequest(parameters);
            case '/token': return this.#grant(parameters);
            case '/revoke': return this.#revoke(parameters);
            default: return { status: 404 };
        }
    }

    #discover(): Result
    {
        const body =
        {
            issuer: this.#issuer,
            authorization_endpoint: `${this.#issuer}/authorize`,
            pushed_authorization_request_endpoint: this.#supportsPushedRequests === true ? `${this.#issuer}/par` : undefined,
            token_endpoint: `${this.#issuer}/token`,
            userinfo_endpoint: `${this.#issuer}/userinfo`,
            revocation_endpoint: `${this.#issuer}/revoke`
        };

        return { status: 200, body };
    }

    #getUserInfo(request: IncomingMessage): Result
    {
        if (this.#acceptsUserInfoRequests === false)
        {
            return { status: 500 };
        }

        const token = request.headers.authorization?.replace(/^Bearer /i, '') ?? '';

        if (this.#accessTokens.has(token) === false)
        {
            return { status: 401 };
        }

        return { status: 200, body: { ...this.#userInfo, ...this.#claims } };
    }

    #pushRequest(parameters: URLSearchParams): Result
    {
        const requestUri = `urn:ietf:params:oauth:request_uri:${crypto.randomUUID()}`;

        this.#requests.set(requestUri, parameters);

        return { status: 201, body: { request_uri: requestUri, expires_in: 60 } };
    }

    #grant(parameters: URLSearchParams): Result
    {
        switch (parameters.get('grant_type'))
        {
            case 'authorization_code': return this.#grantCode(parameters);
            case 'refresh_token': return this.#grantRefresh(parameters);
            default: return { status: 400, body: { error: 'unsupported_grant_type' } };
        }
    }

    #grantCode(parameters: URLSearchParams): Result
    {
        const code = parameters.get('code') ?? '';
        const request = this.#codes.get(code);
        const challenge = crypto.createHash('sha256').update(parameters.get('code_verifier') ?? '').digest('base64url');

        this.#codes.delete(code);

        if (request === undefined
            || request.get('code_challenge') !== challenge
            || request.get('redirect_uri') !== parameters.get('redirect_uri'))
        {
            return { status: 400, body: { error: 'invalid_grant' } };
        }

        return this.#issueTokens(this.#nonce ?? request.get('nonce') ?? undefined);
    }

    #grantRefresh(parameters: URLSearchParams): Result
    {
        const refreshToken = parameters.get('refresh_token') ?? '';

        if (this.#refreshTokens.has(refreshToken) === false)
        {
            return { status: 400, body: { error: 'invalid_grant' } };
        }

        // Without a replacement, the current refresh token stays valid

        if (this.#issuesRefreshTokens === true)
        {
            this.#refreshTokens.delete(refreshToken);
        }

        return this.#issueTokens();
    }

    #revoke(parameters: URLSearchParams): Result
    {
        if (this.#acceptsRevocations === false)
        {
            return { status: 500 };
        }

        this.#revokedTokens.push(parameters.get('token') ?? '');

        return { status: 200 };
    }

    #issueTokens(nonce?: string): Result
    {
        const accessToken = crypto.randomUUID();
        const refreshToken = this.#issuesRefreshTokens === true ? crypto.randomUUID() : undefined;

        this.#accessTokens.add(accessToken);

        if (refreshToken !== undefined)
        {
            this.#refreshTokens.add(refreshToken);
        }

        const body =
        {
            access_token: accessToken,
            refresh_token: refreshToken,
            id_token: this.#issuesIdTokens === true ? this.#createIdToken(nonce) : undefined,
            expires_in: this.#issuesExpiration === true ? this.#tokenLifetime : undefined,
            token_type: 'bearer'
        };

        return { status: 200, body };
    }

    #createIdToken(nonce?: string): string
    {
        const iat = Math.floor(Date.now() / MILLISECONDS_PER_SECOND);

        const claims =
        {
            iss: this.#issuer,
            aud: this.#client.id,
            sub: this.#subject ?? this.#userInfo.sub,
            exp: iat + (this.#idTokenLifetime ?? this.#tokenLifetime),
            iat,
            nonce
        };

        const content = [{ alg: 'RS256' }, claims]
            .map(part => Buffer.from(JSON.stringify(part)).toString('base64url'))
            .join('.');

        const signature = crypto.sign('sha256', Buffer.from(content), this.#privateKey).toString('base64url');

        return `${content}.${signature}`;
    }
}
