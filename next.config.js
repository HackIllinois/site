const isDev = process.env.NODE_ENV === "development";

function getOrigin(rawUrl) {
    if (!rawUrl) return null;
    try {
        return new URL(rawUrl.trim()).origin;
    } catch {
        return null;
    }
}

function uniqueSources(sources) {
    return [...new Set(sources.filter(Boolean))].join(" ");
}

function buildContentSecurityPolicy() {
    const apiOrigins = [
        "https://adonix.hackillinois.org",
        getOrigin(process.env.NEXT_PUBLIC_API_BASE_URL)
    ];

    const posthogOrigins = [
        "https://r.hackillinois.org",
        "https://us.i.posthog.com",
        "https://us-assets.i.posthog.com",
        getOrigin(process.env.NEXT_PUBLIC_POSTHOG_HOST),
        getOrigin(process.env.NEXT_PUBLIC_POSTHOG_UI_HOST)
    ];

    const directives = [
        "default-src 'self'",
        `script-src ${uniqueSources([
            "'self'",
            "'unsafe-inline'",
            isDev ? "'unsafe-eval'" : null,
            ...posthogOrigins
        ])}`,
        `style-src ${uniqueSources([
            "'self'",
            "'unsafe-inline'",
            "https://fonts.googleapis.com"
        ])}`,
        "font-src 'self' https://fonts.gstatic.com data:",
        `img-src ${uniqueSources([
            "'self'",
            "data:",
            "blob:",
            "https://raw.githubusercontent.com",
            "https://github.com",
            ...posthogOrigins
        ])}`,
        `connect-src ${uniqueSources([
            "'self'",
            ...apiOrigins,
            ...posthogOrigins,
            "https://*.amazonaws.com",
            isDev ? "ws: wss:" : null
        ])}`,
        "object-src 'self' https://hackillinois.org",
        "worker-src 'self' blob:",
        "frame-ancestors 'self'",
        "base-uri 'self'",
        "form-action 'self'"
    ];

    return directives.join("; ");
}

/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "github.com"
            },
            {
                protocol: "https",
                hostname: "raw.githubusercontent.com"
            }
        ]
    },
    async headers() {
        return [
            {
                source: "/(.*)",
                headers: [
                    {
                        key: "Strict-Transport-Security",
                        value: "max-age=31536000; includeSubDomains"
                    },
                    {
                        key: "Referrer-Policy",
                        value: "strict-origin-when-cross-origin"
                    },
                    {
                        key: "X-Content-Type-Options",
                        value: "nosniff"
                    },
                    {
                        key: "X-Frame-Options",
                        value: "SAMEORIGIN"
                    },
                    {
                        key: "Permissions-Policy",
                        value: "camera=(), microphone=(), geolocation=()"
                    },
                    {
                        key: "Content-Security-Policy",
                        value: buildContentSecurityPolicy()
                    }
                ]
            }
        ];
    }
};

module.exports = nextConfig;
