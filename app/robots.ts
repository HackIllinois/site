import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            {
                userAgent: "*",
                allow: "/",
                disallow: [
                    "/register/general",
                    "/profile",
                    "/profile-setup",
                    "/rsvp",
                    "/profile-unavailable",
                    "/rsvp-unavailable",
                    "/registration-closed",
                    "/challenge/description",
                    "/challenge/result"
                ]
            }
        ]
    };
}
