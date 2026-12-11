"use client";

import { prizesEnabled } from "@/app/prizes/availability";
import Analytics from "@/components/Analytics/Analytics";
import Footer from "@/components/Footer/Footer";
import Navbar from "@/components/Navbar/Navbar";
import ReferralCapture from "@/components/ReferralCapture/ReferralCapture";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { montserrat, inter, manrope, oswald } from "@/theme/fonts";

const StandardSiteLayout = dynamic(() => import("@/app/StandardSiteLayout"));
const LegacyFonts = dynamic(() => import("@/app/LegacyFonts"));

export default function SiteShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const hideFooter = pathname === "/faq";
    const isFrontier =
        ["/", "/challenge", "/job-board", "/travel"].includes(pathname) ||
        (prizesEnabled && pathname === "/prizes");
    // Ultra is only used by the registration headings and the wordmark on the
    // closed/unavailable pages. Frontier pages load their own local Ultra file.
    const usesUltra =
        pathname.startsWith("/register") ||
        [
            "/rsvp-unavailable",
            "/profile-unavailable",
            "/registration-closed"
        ].includes(pathname);
    const legacyFontRoutes = [
        "/faq",
        "/rsvp",
        "/rsvp-unavailable",
        "/profile",
        "/profile-setup",
        "/profile-unavailable",
        "/registration-closed",
        "/ctf",
        "/judges",
        "/mentors"
    ];
    const usesLegacyFonts = legacyFontRoutes.some(
        route => pathname === route || pathname.startsWith(`${route}/`)
    );
    return (
        <html lang="en">
            <body
                data-site-layout={isFrontier ? "frontier" : "standard"}
                data-site-route={pathname}
                className={`${montserrat.variable} ${inter.variable} ${manrope.variable} ${oswald.variable} ${montserrat.className}`}
            >
                {!isFrontier && usesUltra && (
                    // React hoists this into <head>. The rule targets
                    // pages/_document.js; this shell wraps every route.
                    // eslint-disable-next-line @next/next/no-page-custom-font
                    <link
                        href="https://fonts.googleapis.com/css2?family=Ultra&display=swap"
                        rel="stylesheet"
                        precedence="default"
                    />
                )}
                <Analytics />
                <ReferralCapture />
                <Navbar />
                {isFrontier ? (
                    children
                ) : (
                    <StandardSiteLayout>
                        {usesLegacyFonts ? (
                            <LegacyFonts>{children}</LegacyFonts>
                        ) : (
                            children
                        )}
                    </StandardSiteLayout>
                )}
                {!hideFooter && pathname !== "/" && <Footer />}
            </body>
        </html>
    );
}
