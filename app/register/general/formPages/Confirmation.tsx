"use client";

import { Box, IconButton, Typography } from "@mui/material";
import { montserrat } from "@/theme/fonts";
import { trackClick } from "@/util/analytics";

const SOCIAL_LINKS = {
    instagram: "https://www.instagram.com/hackillinois/",
    twitter: "https://twitter.com/hackillinois",
    linkedin: "https://www.linkedin.com/company/hackillinois/"
};

const SocialIconButton = ({
    href,
    label,
    network,
    icon
}: {
    href: string;
    label: string;
    /** Short name for analytics, for example "instagram". */
    network: string;
    icon: string;
}) => (
    <IconButton
        component="a"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        {...trackClick(`social_confirmation_${network}`)}
        sx={{
            width: 56,
            height: 62,
            p: 0,
            borderRadius: 0,
            transition: "transform 150ms ease",
            "&:hover": {
                backgroundColor: "transparent",
                transform: "translateY(-2px)"
            }
        }}
    >
        <Box
            component="img"
            src={icon}
            alt=""
            sx={{ width: 56, height: 62, display: "block" }}
        />
    </IconButton>
);

const Confirmation = () => {
    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "flex-start",
                textAlign: "center",
                mt: 2,
                px: 2
            }}
        >
            <Box
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "100%",
                    maxWidth: 700
                }}
            >
                <Typography
                    sx={{
                        color: "#FFF",
                        textAlign: "center",
                        textShadow: "0 6px 0 rgba(97, 19, 13, 0.8)",
                        fontFamily: "Ultra",
                        fontWeight: 400,
                        fontSize: "50.196px",
                        fontStyle: "normal",
                        lineHeight: "normal",
                        letterSpacing: "3px",
                        mb: 3,
                        zIndex: 1,
                        whiteSpace: "pre-line"
                    }}
                >
                    {"Application\nSubmitted!"}
                </Typography>

                <Typography
                    sx={{
                        fontFamily: `${montserrat.style.fontFamily}, sans-serif`,
                        fontWeight: 500,
                        fontSize: { xs: "14px", sm: "18px" },
                        color: "rgba(255,255,255,0.9)",
                        mb: 1,
                        zIndex: 1,
                        textShadow: "1px 1px 6px rgba(0,0,0,0.3)"
                    }}
                >
                    Thank you for applying to HackIllinois 2027!
                </Typography>
                <Typography
                    sx={{
                        fontFamily: `${montserrat.style.fontFamily}, sans-serif`,
                        fontWeight: 500,
                        fontSize: { xs: "14px", sm: "18px" },
                        color: "rgba(255,255,255,0.9)",
                        mb: 4,
                        zIndex: 1,
                        textShadow: "1px 1px 6px rgba(0,0,0,0.3)"
                    }}
                >
                    Status updates will be sent to your email.
                </Typography>

                <Typography
                    sx={{
                        fontFamily: `${montserrat.style.fontFamily}, sans-serif`,
                        fontWeight: 500,
                        fontSize: { xs: "13px", sm: "16px" },
                        color: "rgba(255,255,255,0.75)",
                        mb: 2,
                        zIndex: 1
                    }}
                >
                    Stay tuned for more HackIllinois news on our social media!
                </Typography>

                <Box sx={{ display: "flex", gap: 2, zIndex: 1 }}>
                    <SocialIconButton
                        href={SOCIAL_LINKS.instagram}
                        label="Instagram"
                        network="instagram"
                        icon="/registration/icons/instagram.svg"
                    />
                    <SocialIconButton
                        href={SOCIAL_LINKS.linkedin}
                        label="LinkedIn"
                        network="linkedin"
                        icon="/registration/icons/linkedin.svg"
                    />
                    <SocialIconButton
                        href={SOCIAL_LINKS.twitter}
                        label="X / Twitter"
                        network="x"
                        icon="/registration/icons/twitter.svg"
                    />
                </Box>
            </Box>
        </Box>
    );
};

export default Confirmation;
