
import crypto from 'node:crypto';

import type { Configuration, DiscoveryRequestOptions, IDToken, TokenEndpointResponse, TokenEndpointResponseHelpers, UserInfoResponse } from 'openid-client';
import { AuthorizationResponseError, ResponseBodyError, allowInsecureRequests, authorizationCodeGrant, buildAuthorizationUrl, buildAuthorizationUrlWithPAR, calculatePKCECodeChallenge, discovery, fetchUserInfo, randomNonce, randomPKCECodeVerifier, refreshTokenGrant, tokenRevocation } from 'openid-client';

import type { Driver, Identity, LoginRequest, Session } from '@theshelf/authentication';
import { LoginExpired, LoginFailed, NotConnected, RefreshFailed, SecretManager, generateId } from '@theshelf/authentication';

import InvalidRedirectPath from './errors/InvalidRedirectPath.js';
import InvalidScope from './errors/InvalidScope.js';

type ResponseType = 'code';
type ResponseMode = 'query' | 'form_post';

type OpenIDConfiguration = {
    issuer: string;
    clientId: string;
    clientSecret: string;
    redirectPath: string;
    signingSecret: string;
    scope?: string;
    responseType?: ResponseType;
    responseMode?: ResponseMode;
    allowInsecureRequests: boolean;
    ttl?: number;
};

type Tokens = TokenEndpointResponse & TokenEndpointResponseHelpers;

type Secret = {
    codeVerifier: string;
    nonce: string;
    loginKey: string;
};

const REQUIRED_SCOPE = 'openid';
const SCOPE_SEPARATOR = ' ';
const DEFAULT_SCOPE = 'openid profile email';

const DEFAULT_RESPONSE_TYPE = 'code';
const DEFAULT_RESPONSE_MODE: ResponseMode = 'form_post';

const CODE_CHALLENGE_METHOD = 'S256';
const HMAC_ALGORITHM = 'sha512';
const URL_ENCODING = 'base64url';

const STATE_PAYLOAD_SIZE = 64;
const LOGIN_KEY_SIZE = 32;
const MILLISECONDS_PER_SECOND = 1_000;

const REDIRECT_PATH_EXCLUSIONS = /[?#]/;
const SAFE_ERROR_CODE = /^[\w.-]{1,64}$/;

export default class OpenID implements Driver
{
    readonly #configuration: OpenIDConfiguration;
    readonly #secretManager: SecretManager<Secret>;
    
    #clientConfiguration?: Configuration;

    constructor(configuration: OpenIDConfiguration)
    {
        this.#validateRedirectPath(configuration.redirectPath);
        this.#validateScope(configuration.scope ?? DEFAULT_SCOPE);

        this.#configuration = configuration;

        this.#secretManager = new SecretManager(configuration.ttl);
    }

    get name(): string { return OpenID.name; }

    get connected(): boolean
    {
        return this.#clientConfiguration !== undefined;
    }

    async connect(): Promise<void>
    {
        const issuer = new URL(this.#configuration.issuer);
        const clientId = this.#configuration.clientId;
        const clientSecret = this.#configuration.clientSecret;
        const requestOptions = this.#getRequestOptions();

        this.#clientConfiguration = await discovery(issuer, clientId, clientSecret, undefined, requestOptions);

        this.#secretManager.start();
    }

    async disconnect(): Promise<void>
    {
        this.#secretManager.stop();

        this.#clientConfiguration = undefined;
    }

    async getLoginUrl(origin: string): Promise<LoginRequest>
    {
        const redirect_uri = new URL(this.#configuration.redirectPath, origin).href;
        const scope = this.#configuration.scope ?? DEFAULT_SCOPE;

        const nonce = randomNonce();
        const codeVerifier = randomPKCECodeVerifier();
        const code_challenge = await calculatePKCECodeChallenge(codeVerifier);
        const code_challenge_method = CODE_CHALLENGE_METHOD;
        const response_type = this.#configuration.responseType ?? DEFAULT_RESPONSE_TYPE;
        const response_mode = this.#configuration.responseMode ?? DEFAULT_RESPONSE_MODE;
        
        const payload = this.#createPayload();
        const state = this.#calculateState(payload);

        const parameters: Record<string, string> = {
            redirect_uri,
            scope,
            code_challenge,
            code_challenge_method,
            response_type,
            response_mode,
            state,
            nonce
        };

        const clientConfiguration = this.#getClientConfiguration();
        const redirectTo = await this.#requestLoginUrl(clientConfiguration, parameters);

        // The driver can be disconnected while waiting for the IDP
        this.#validateConnection();

        const loginKey = this.#createLoginKey();
        const secret: Secret = { codeVerifier, nonce, loginKey };
        
        this.#secretManager.set(state, secret);

        return { url: redirectTo.href, loginKey };
    }

    async login(origin: string, data: Record<string, unknown>, loginKey: string | undefined): Promise<Session>
    {
        const clientConfiguration = this.#getClientConfiguration();
        const url = new URL(this.#configuration.redirectPath, origin);

        for (const [key, value] of Object.entries(data))
        {
            url.searchParams.set(key, String(value));
        }

        const state = this.#getState(data);
        const secret = this.#secretManager.get(state);

        if (secret === undefined)
        {
            throw new LoginExpired();
        }

        this.#validateLoginKey(loginKey, secret.loginKey);

        const tokens = await this.#requestTokens(clientConfiguration, url, state, secret);

        const access_token = tokens.access_token;
        const claims = this.#getClaims(tokens);

        const sub = claims.sub;
        const expires = this.#getExpiration(tokens);

        if (expires === undefined)
        {
            throw new LoginFailed('Missing expiration');
        }

        const userInfo = await this.#requestUserInfo(clientConfiguration, access_token, sub);

        const identity: Identity = {
            subject: sub,
            name: userInfo.name,
            nickname: userInfo.nickname,
            picture: userInfo.picture,
            email: userInfo.email,
            email_verified: this.#isVerified(userInfo.email_verified)
        };

        return {
            id: generateId(),
            identity: identity,
            accessToken: tokens.access_token,
            refreshToken: tokens.refresh_token,
            expires
        };
    }

    async refresh(session: Session): Promise<Session>
    {
        if (session.refreshToken === undefined)
        {
            throw new RefreshFailed('Missing refresh token');
        }

        const subject = this.#getSubject(session);

        const config = this.#getClientConfiguration();
        const tokens = await this.#requestRefresh(config, session.refreshToken);

        this.#validateSubject(tokens, subject);

        const expires = this.#getExpiration(tokens);

        if (expires === undefined)
        {
            throw new RefreshFailed('Missing expiration');
        }

        return {
            id: session.id,
            requester: session.requester,
            identity: session.identity,
            accessToken: tokens.access_token,
            refreshToken: tokens.refresh_token ?? session.refreshToken,
            expires
        };
    }

    async logout(session: Session): Promise<void>
    {
        const config = this.#getClientConfiguration();

        const revocations: Promise<void>[] = [tokenRevocation(config, session.accessToken)];

        if (session.refreshToken !== undefined)
        {
            revocations.push(tokenRevocation(config, session.refreshToken));
        }

        await Promise.allSettled(revocations);
    }

    #validateRedirectPath(path: string): void
    {
        if (REDIRECT_PATH_EXCLUSIONS.test(path))
        {
            throw new InvalidRedirectPath(path);
        }
    }

    #validateScope(scope: string): void
    {
        if (scope.split(SCOPE_SEPARATOR).includes(REQUIRED_SCOPE) === false)
        {
            throw new InvalidScope(scope);
        }
    }

    #getClientConfiguration(): Configuration
    {
        if (this.#clientConfiguration === undefined)
        {
            throw new NotConnected('OpenID client not connected');
        }

        return this.#clientConfiguration;
    }

    #validateConnection(): void
    {
        if (this.connected === false)
        {
            throw new NotConnected('OpenID client not connected');
        }
    }

    #getRequestOptions(): DiscoveryRequestOptions
    {
        const options: DiscoveryRequestOptions = {};

        if (this.#configuration.allowInsecureRequests === true)
        {
            options.execute = [allowInsecureRequests];
        }

        return options;
    }

    async #requestLoginUrl(clientConfiguration: Configuration, parameters: Record<string, string>): Promise<URL>
    {
        const { pushed_authorization_request_endpoint } = clientConfiguration.serverMetadata();

        try
        {
            if (pushed_authorization_request_endpoint === undefined)
            {
                return buildAuthorizationUrl(clientConfiguration, parameters);
            }

            return await buildAuthorizationUrlWithPAR(clientConfiguration, parameters);
        }
        catch (error)
        {
            throw new LoginFailed(`Login request failed: ${this.#getErrorCode(error)}`, error);
        }
    }

    async #requestTokens(clientConfiguration: Configuration, url: URL, state: string, secret: Secret): Promise<Tokens>
    {
        try
        {
            return await authorizationCodeGrant(clientConfiguration, url, {
                pkceCodeVerifier: secret.codeVerifier,
                expectedNonce: secret.nonce,
                expectedState: state,
                idTokenExpected: true
            });
        }
        catch (error)
        {
            throw new LoginFailed(`Login failed: ${this.#getErrorCode(error)}`, error);
        }
    }

    async #requestUserInfo(clientConfiguration: Configuration, accessToken: string, subject: string): Promise<UserInfoResponse>
    {
        try
        {
            return await fetchUserInfo(clientConfiguration, accessToken, subject);
        }
        catch (error)
        {
            throw new LoginFailed(`Login failed: ${this.#getErrorCode(error)}`, error);
        }
    }

    async #requestRefresh(clientConfiguration: Configuration, refreshToken: string): Promise<Tokens>
    {
        try
        {
            return await refreshTokenGrant(clientConfiguration, refreshToken);
        }
        catch (error)
        {
            throw new RefreshFailed(`Refresh failed: ${this.#getErrorCode(error)}`, error);
        }
    }

    #getErrorCode(error: unknown): string
    {
        // The code ends up in logs and can come from the request, so only accept safe values

        if ((error instanceof AuthorizationResponseError || error instanceof ResponseBodyError) && SAFE_ERROR_CODE.test(error.error))
        {
            return error.error;
        }

        if (error instanceof Error === false)
        {
            return 'unknown';
        }

        return 'code' in error && typeof error.code === 'string' ? error.code : error.name;
    }

    #getClaims(tokens: Tokens): IDToken
    {
        const claims = tokens.claims();

        if (claims === undefined)
        {
            throw new LoginFailed('No claims in ID token');
        }

        return claims;
    }

    #getSubject(session: Session): string
    {
        // Applications can have stored sessions from before the subject existed

        const subject = session.identity.subject as string | undefined;

        if (subject === undefined)
        {
            throw new RefreshFailed('Missing subject');
        }

        return subject;
    }

    #validateSubject(tokens: Tokens, expected: string): void
    {
        // An IDP may leave out the ID token when refreshing, and then there is nothing to compare

        const claims = tokens.claims();

        if (claims !== undefined && claims.sub !== expected)
        {
            throw new RefreshFailed('Invalid subject');
        }
    }

    #isVerified(claim: unknown): boolean
    {
        // An IDP may send the claim as a string, and 'false' is truthy

        return claim === true || claim === 'true';
    }

    #getExpiration(tokens: Tokens): Date | undefined
    {
        // The session is only useful while its access token works, so the ID token is just a fallback

        const expiresIn = tokens.expiresIn();

        if (expiresIn !== undefined)
        {
            return new Date(Date.now() + expiresIn * MILLISECONDS_PER_SECOND);
        }

        const claims = tokens.claims();

        return claims === undefined ? undefined : new Date(claims.exp * MILLISECONDS_PER_SECOND);
    }

    #createPayload(): string
    {
        return crypto.randomBytes(STATE_PAYLOAD_SIZE).toString('base64');
    }

    #createLoginKey(): string
    {
        return crypto.randomBytes(LOGIN_KEY_SIZE).toString(URL_ENCODING);
    }

    #calculateState(data: string): string
    {
        const value = Buffer.from(data).toString(URL_ENCODING);
        const signature = crypto.createHmac(HMAC_ALGORITHM, this.#configuration.signingSecret).update(data).digest(URL_ENCODING);

        return `${value}.${signature}`;
    }

    #validateLoginKey(actual: string | undefined, expected: string): void
    {
        // Without this check, an attacker can log a victim in to the attacker's account

        if (actual === undefined)
        {
            throw new LoginFailed('Invalid login key');
        }

        const actualKey = Buffer.from(actual);
        const expectedKey = Buffer.from(expected);

        if (actualKey.length !== expectedKey.length || crypto.timingSafeEqual(actualKey, expectedKey) === false)
        {
            throw new LoginFailed('Invalid login key');
        }
    }

    #getState(data: Record<string, unknown>): string
    {
        const state = data.state;

        if (typeof state !== 'string')
        {
            throw new LoginFailed('Invalid state');
        }

        const parts = state.split('.');
      
        if (parts.length !== 2)
        {
            throw new LoginFailed('Invalid state');
        }

        const [value, signature] = parts;

        const decodedValue = Buffer.from(value, URL_ENCODING).toString('utf8');
        const decodedSignature = Buffer.from(signature, URL_ENCODING);

        const check = Buffer.from(crypto.createHmac(HMAC_ALGORITHM, this.#configuration.signingSecret).update(decodedValue).digest());

        if (check.length !== decodedSignature.length || crypto.timingSafeEqual(check, decodedSignature) === false)
        {
            throw new LoginFailed('Invalid state');
        }

        return state;
    }
}
