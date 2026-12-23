
type Identity = {
    subject: string;
    name: string | undefined;
    nickname: string | undefined;
    picture: string | undefined;
    email: string | undefined;
    email_verified: boolean;
};

type Token = string;

type LoginRequest = {
    url: string;
    loginKey: string;
};

type Session = {
    id: string;
    key?: string;
    requester?: unknown;
    identity: Identity;
    accessToken: Token;
    refreshToken?: Token;
    expires: Date;
};

export type { Identity, LoginRequest, Session, Token };
