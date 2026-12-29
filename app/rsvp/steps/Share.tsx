"use client";

import SectionHeader from "@/app/register/general/components/SectionHeader";
import NavigationButton from "@/components/Form/NavigationButton/NavigationButton";
import { manrope } from "@/theme/fonts";
import { trackClick } from "@/util/analytics";
import { Alert, Box, Button, Typography } from "@mui/material";
import { useState } from "react";
import { SHARE_IMAGE, shareCaption } from "../constants";

const font = `${manrope.style.fontFamily}, sans-serif`;

const actionSx = {
    px: 3,
    py: 1,
    color: "#FFF",
    borderColor: "#FFF",
    fontFamily: font,
    fontSize: "17px",
    textTransform: "none",
    "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.15)" }
} as const;

type ShareProps = {
    pro: boolean;
    /** Set when the RSVP worked but the directory card was not published. */
    onRetryDirectory?: () => void;
    retryingDirectory: boolean;
};

const Share = ({ pro, onRetryDirectory, retryingDirectory }: ShareProps) => {
    const [copyResult, setCopyResult] = useState("");
    const caption = shareCaption(pro);

    const copyCaption = async () => {
        try {
            await navigator.clipboard.writeText(caption);
            setCopyResult("Caption copied!");
        } catch {
            setCopyResult("Couldn't copy. Select the text and copy it.");
        }
    };

    return (
        <Box
            sx={{
                px: { xs: 3, md: 6 },
                maxWidth: 1000,
                mx: "auto",
                textAlign: "center",
                color: "#FFF",
                fontFamily: font,
                // Keeps the long title word inside a phone screen.
                "& h1": { fontSize: "min(40px, 8.4vw)" }
            }}
        >
            <SectionHeader title="YOU'RE CONFIRMED!" />
            <Typography sx={{ mb: 4, fontFamily: font, fontSize: "20px" }}>
                Your spot at HackIllinois 2027 is saved. Now share your
                acceptance!
            </Typography>
            {onRetryDirectory && (
                <Alert
                    severity="warning"
                    sx={{ mb: 4, textAlign: "left" }}
                    action={
                        <Button
                            color="inherit"
                            disabled={retryingDirectory}
                            onClick={onRetryDirectory}
                        >
                            Try again
                        </Button>
                    }
                >
                    Your spot is confirmed, but we couldn&apos;t add you to the
                    hacker directory.
                </Alert>
            )}
            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                    gap: 3,
                    alignItems: "start"
                }}
            >
                <Box>
                    <Box
                        component="img"
                        src={SHARE_IMAGE}
                        alt="Image for your LinkedIn post: I'm going to HackIllinois 2027"
                        sx={{
                            display: "block",
                            width: "100%",
                            height: "auto",
                            mb: 2,
                            borderRadius: 2
                        }}
                    />
                    <Button
                        component="a"
                        href={SHARE_IMAGE}
                        download="hackillinois-2027.png"
                        variant="outlined"
                        sx={actionSx}
                        {...trackClick("rsvp_download_image")}
                    >
                        Download image
                    </Button>
                </Box>
                <Box>
                    <Box
                        sx={{
                            mb: 2,
                            p: 3,
                            borderRadius: 2,
                            backgroundColor: "#FFF",
                            color: "#000",
                            textAlign: "left",
                            whiteSpace: "pre-line",
                            overflowWrap: "anywhere"
                        }}
                    >
                        {caption}
                    </Box>
                    <Button
                        variant="outlined"
                        sx={actionSx}
                        onClick={copyCaption}
                        {...trackClick("rsvp_copy_caption")}
                    >
                        Copy caption
                    </Button>
                    <Box role="status" sx={{ mt: 1, minHeight: 24 }}>
                        {copyResult}
                    </Box>
                </Box>
            </Box>
            <Box
                sx={{
                    mt: 5,
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "center",
                    gap: 3
                }}
            >
                <NavigationButton
                    text="POST ON LINKEDIN"
                    theme="ocean"
                    pointRight
                    onClick={() =>
                        window.open(
                            `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(caption)}`,
                            "_blank",
                            "noopener"
                        )
                    }
                    {...trackClick("rsvp_open_linkedin")}
                />
                <NavigationButton
                    href="/profile"
                    text="MY PROFILE"
                    theme="ocean"
                    pointRight
                    {...trackClick("rsvp_open_profile")}
                />
            </Box>
        </Box>
    );
};

export default Share;
