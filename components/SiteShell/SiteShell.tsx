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
    const isFrontier =
        ["/", "/challenge", "/job-board", "/travel"].includes(pathname) ||
        (prizesEnabled && pathname === "/prizes");
    const legacyFontRoutes = [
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
                {pathname !== "/" && <Footer />}
            </body>
        </html>
    );
}
