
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

export type { OpenIDConfiguration, ResponseMode, ResponseType };
