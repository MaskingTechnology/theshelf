
export const HttpMethods =
{
    GET: 'GET',
    POST: 'POST',
    PUT: 'PUT',
    PATCH: 'PATCH',
    DELETE: 'DELETE',
    HEAD: 'HEAD'
} as const;

export type HttpMethod = typeof HttpMethods[keyof typeof HttpMethods];

export const RedirectModes =
{
    FOLLOW: 'follow',
    MANUAL: 'manual'
} as const;

export type RedirectMode = typeof RedirectModes[keyof typeof RedirectModes];
