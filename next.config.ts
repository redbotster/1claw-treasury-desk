import type { NextConfig } from "next";

/**
 * Next.js blocks cross-origin requests to dev-only assets by default, so a dev
 * server reached from another machine on the LAN serves HTML but fails to load
 * its HMR client and chunks. `allowedDevOrigins` is what unblocks it.
 *
 * Matching is exact-string or dot-segment wildcard — **not** CIDR. `10.0.0.0/8`
 * is silently dead config; `10.*.*.*` is what actually matches, because an IPv4
 * address is treated as four dot-separated segments exactly like a hostname.
 *
 * Development only — `next start` does not consult this list.
 */
const nextConfig: NextConfig = {
  allowedDevOrigins: [
    // Private IPv4 ranges, as segment wildcards.
    "192.168.*.*",
    "10.*.*.*",
    "172.16.*.*",
    "172.17.*.*",
    "172.18.*.*",
    "172.19.*.*",
    "172.20.*.*",
    "172.21.*.*",
    "172.22.*.*",
    "172.23.*.*",
    "172.24.*.*",
    "172.25.*.*",
    "172.26.*.*",
    "172.27.*.*",
    "172.28.*.*",
    "172.29.*.*",
    "172.30.*.*",
    "172.31.*.*",
    // Bonjour / mDNS names, e.g. http://secure.local:3000
    "*.local",
  ],
};

export default nextConfig;
