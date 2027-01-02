
type Identity = {
    readonly subject: string;
    readonly name: string | undefined;
    readonly nickname: string | undefined;
    readonly picture: string | undefined;
    readonly email: string | undefined;
    readonly email_verified: boolean;
};

type Token = string;

type LoginRequest = {
    readonly url: string;
    readonly loginKey: string;
};

type Session = {
    readonly id: string;
    readonly key?: string;
    readonly requester?: unknown;
    readonly identity: Identity;
    readonly accessToken: Token;
    readonly refreshToken?: Token;
    readonly expires: Date;
};

export type { Identity, LoginRequest, Session, Token };
