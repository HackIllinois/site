import SiteShell from "@/components/SiteShell/SiteShell";
import type { Metadata, Viewport } from "next";
import "./globals.scss";

export const metadata: Metadata = {
    metadataBase: new URL("https://hackillinois.org"),
    title: {
        default: "HackIllinois 2027",
        template: "%s | HackIllinois 2027"
    },
    description:
        "Forge Your Frontier at HackIllinois 2027. February 26 – 28 2027. Registrations open.",
    openGraph: {
        type: "website",
        siteName: "HackIllinois",
        images: [
            {
                url: "/og-image-2027.jpg",
                width: 1200,
                height: 630,
                alt: "HackIllinois 2027"
            }
        ]
    },
    twitter: {
        card: "summary_large_image"
    }
};

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover"
};

export default function Layout({ children }: { children: React.ReactNode }) {
    return <SiteShell>{children}</SiteShell>;
}
