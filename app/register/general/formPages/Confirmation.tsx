"use client";

import { Box, Typography } from "@mui/material";
import { montserrat } from "@/theme/fonts";
import SocialLinks from "../components/SocialLinks";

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

                <SocialLinks placement="confirmation" />
            </Box>
        </Box>
    );
};

export default Confirmation;
