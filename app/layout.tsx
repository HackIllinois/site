"use client";

import { prizesEnabled } from "@/app/prizes/availability";
import Analytics from "@/components/Analytics/Analytics";
import Footer from "@/components/Footer/Footer";
import Navbar from "@/components/Navbar/Navbar";
import ReferralCapture from "@/components/ReferralCapture/ReferralCapture";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { montserrat, inter, manrope, oswald } from "../theme/fonts";
import "./globals.scss";

const StandardSiteLayout = dynamic(() => import("./StandardSiteLayout"));
const LegacyFonts = dynamic(() => import("./LegacyFonts"));

export default function Layout({ children }: { children: React.ReactNode }) {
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
            <head>
                {!isFrontier && (
                    <>
                        <title>HackIllinois 2027</title>
                        <meta
                            name="description"
                            content="Forge Your Frontier at HackIllinois 2027. February 26 – 28 2027. Registrations open."
                        />
                        <meta
                            name="viewport"
                            content="width=device-width, initial-scale=1, viewport-fit=cover"
                        />

                        {/* OpenGraph */}
                        <meta property="og:title" content="HackIllinois 2027" />
                        <meta
                            property="og:description"
                            content="Forge Your Frontier at HackIllinois 2027. February 26 – 28 2027. Registrations open."
                        />
                        <meta property="og:type" content="website" />
                        <meta property="og:site_name" content="HackIllinois" />
                        <meta
                            property="og:url"
                            content="https://hackillinois.org"
                        />
                        <meta
                            property="og:image"
                            content="https://hackillinois.org/og-image.jpg"
                        />
                        <meta property="og:image:width" content="1200" />
                        <meta property="og:image:height" content="630" />
                        <meta
                            property="og:image:alt"
                            content="HackIllinois 2027"
                        />

                        {/* Twitter */}
                        <meta
                            name="twitter:card"
                            content="summary_large_image"
                        />
                        <meta
                            name="twitter:title"
                            content="HackIllinois 2027"
                        />
                        <meta
                            name="twitter:description"
                            content="Forge Your Frontier at HackIllinois 2027. February 26 – 28 2027. Registrations open."
                        />
                        <meta
                            name="twitter:image"
                            content="https://hackillinois.org/og-image.jpg"
                        />
                        {usesUltra && (
                            <link
                                href="https://fonts.googleapis.com/css2?family=Ultra&display=swap"
                                rel="stylesheet"
                            />
                        )}
                    </>
                )}
            </head>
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
                {!hideFooter && pathname !== "/" && <Footer />}
            </body>
        </html>
    );
}
