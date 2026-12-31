
import type { RequestOptions } from 'web-push';

export type VapidDetails = NonNullable<RequestOptions['vapidDetails']>;

export type WebPushConfiguration = Pick<RequestOptions, 'timeout' | 'proxy' | 'agent'> & {
    vapidDetails: VapidDetails;
    allowedHosts?: string[]; // An entry '*.example.com' matches any subdomain of example.com
};

export type WebPushOptions = Pick<RequestOptions, 'TTL' | 'urgency' | 'topic'>;
