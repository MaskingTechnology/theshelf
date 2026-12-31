
const WILDCARD_PREFIX = '*.';

export default function isAllowedHost(hostname: string, allowedHosts?: string[]): boolean
{
    if (allowedHosts === undefined) return true;

    return allowedHosts.some(allowedHost =>
    {
        const host = allowedHost.toLowerCase();

        if (host.startsWith(WILDCARD_PREFIX))
        {
            const domain = host.slice(WILDCARD_PREFIX.length);

            return hostname.endsWith(`.${domain}`);
        }

        return hostname === host;
    });
}
