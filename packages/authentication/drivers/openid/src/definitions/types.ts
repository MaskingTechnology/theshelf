
type ResponseType = 'code';
type ResponseMode = 'query' | 'form_post';

type OpenIDConfiguration = {
    readonly issuer: string;
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectPath: string;
    readonly signingSecret: string;
    readonly scope?: string;
    readonly responseType?: ResponseType;
    readonly responseMode?: ResponseMode;
    readonly allowInsecureRequests: boolean;
    readonly ttl?: number;
};

export type { OpenIDConfiguration, ResponseMode, ResponseType };
