"use client";

import { HackIllinoisWordmark } from "@/components/HackIllinoisWordmark/HackIllinoisWordmark";
import RegistrationBackground from "@/components/RegistrationBackground/RegistrationBackground";
import { registrationBackgrounds } from "@/modules/RegistrationBackgrounds";
import { trackClick } from "@/util/analytics";
import {
    IN_APP_CONTINUE_PARAM,
    IN_APP_CONTINUE_VALUE,
    REFERRAL_PARAM,
    parseReferralCode
} from "@/util/referral";
import { Box, Button, Link as MuiLink, Typography } from "@mui/material";
import { useEffect, useState } from "react";

// Only a path on this site: letters, digits, hyphens and slashes.
const SAFE_PATH = /^\/[a-z0-9\-/]*$/i;

/** The page the visitor wanted, with the referral code still on it. */
function readTarget(): { path: string; code: string | null } {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next") ?? "";
    return {
        path:
            SAFE_PATH.test(next) && !next.startsWith("//") ? next : "/register",
        code: parseReferralCode(params.get(REFERRAL_PARAM))
    };
}

const bodyTextSx = {
    color: "white",
    opacity: 0.95,
    fontFamily: "Montserrat",
    fontSize: { xs: "16px", sm: "18px" },
    lineHeight: 1.6,
    maxWidth: "600px",
    mx: "auto"
};

/**
 * Shown in place of Google sign-in to a visitor inside the Instagram or
 * TikTok app (middleware.ts sends them here). Google refuses sign-in in those
 * browsers, so the visitor has to open the page in their phone's browser.
 *
 * The link they copy has the referral code on it, because the cookie with
 * the code stays in the app.
 */
const OpenInBrowser = () => {
    const [link, setLink] = useState("");
    const [continueHref, setContinueHref] = useState("/register");
    const [copied, setCopied] = useState<"yes" | "failed" | null>(null);

    useEffect(() => {
        const { path, code } = readTarget();
        const query = code ? `?${REFERRAL_PARAM}=${code}` : "";
        setLink(`${window.location.origin}${path}${query}`);
        setContinueHref(
            `${path}${query}${query ? "&" : "?"}${IN_APP_CONTINUE_PARAM}=${IN_APP_CONTINUE_VALUE}`
        );
    }, []);

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(link);
            setCopied("yes");
        } catch {
            // Some in-app browsers block the clipboard. The link is on the
            // page, so the visitor can select it.
            setCopied("failed");
        }
    };

    return (
        <Box
            sx={{
                position: "relative",
                minHeight: "100vh",
                width: "100%",
                overflowY: "auto"
            }}
        >
            <RegistrationBackground
                background={registrationBackgrounds.personal_info}
            />
            <Box
                sx={{
                    width: "100%",
                    minHeight: "100vh",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    pt: "120px",
                    pb: { xs: 4, md: "120px" },
                    px: 3
                }}
            >
                <HackIllinoisWordmark sx={{ mb: "40px" }} />

                <Typography
                    variant="h2"
                    component="h1"
                    sx={{
                        mb: 3,
                        color: "white",
                        fontFamily: "Tsukimi Rounded",
                        fontSize: { xs: "28px", sm: "36px", md: "44px" },
                        lineHeight: 1.3
                    }}
                >
                    OPEN THIS PAGE IN YOUR BROWSER
                </Typography>

                <Typography variant="body1" sx={{ ...bodyTextSx, mb: 2 }}>
                    Sign-in with Google does not work inside this app. To
                    register, open this page in Safari or Chrome:
                </Typography>
                <Typography variant="body1" sx={{ ...bodyTextSx, mb: 3 }}>
                    Tap the menu (••• or ⋮) at the top of the screen, then tap
                    &ldquo;Open in browser&rdquo;. Or copy the link below and
                    paste it in your browser.
                </Typography>

                <Typography
                    variant="body2"
                    data-testid="open-in-browser-link"
                    sx={{
                        ...bodyTextSx,
                        mb: 2,
                        fontSize: "15px",
                        overflowWrap: "anywhere",
                        userSelect: "all"
                    }}
                >
                    {link}
                </Typography>

                <Button
                    variant="contained"
                    onClick={copyLink}
                    disabled={!link}
                    sx={{
                        borderRadius: "40px",
                        px: 4,
                        py: 1.5,
                        fontFamily: "Montserrat",
                        fontWeight: 700,
                        fontSize: "16px",
                        color: "white",
                        backgroundImage:
                            "linear-gradient(90deg, #A315D6, #FDAB60)"
                    }}
                    {...trackClick("open_in_browser_copy_link")}
                >
                    {copied === "yes" ? "LINK COPIED" : "COPY LINK"}
                </Button>
                <Typography
                    variant="body2"
                    role="status"
                    sx={{
                        ...bodyTextSx,
                        mt: 1,
                        fontSize: "14px",
                        minHeight: 22
                    }}
                >
                    {copied === "failed"
                        ? "Could not copy. Press and hold the link to copy it."
                        : ""}
                </Typography>

                <MuiLink
                    href={continueHref}
                    sx={{
                        mt: 3,
                        color: "white",
                        opacity: 0.8,
                        fontFamily: "Montserrat",
                        fontSize: "14px",
                        textDecorationColor: "rgba(255, 255, 255, 0.6)"
                    }}
                    {...trackClick("open_in_browser_continue")}
                >
                    Continue in this app
                </MuiLink>
            </Box>
        </Box>
    );
};

export default OpenInBrowser;
