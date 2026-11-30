"use client";

import React, { useState } from "react";
import { Box, Button, TextField, Alert } from "@mui/material";
import { track } from "@/util/analytics";
import { subscribe } from "@/util/api";

export const NewsletterSubscription = () => {
    const [email, setEmail] = useState("");
    const [snackbarOpen, setSnackbarOpen] = useState(false);
    const [snackbarMessage, setSnackbarMessage] = useState("");
    const [snackbarSeverity, setSnackbarSeverity] = useState<
        "success" | "error"
    >("success");

    const handleSubscribeClick = async () => {
        const trimmed = email.trim();

        if (!trimmed) {
            setSnackbarSeverity("error");
            setSnackbarMessage("Add your email to subscribe!");
            setSnackbarOpen(true);
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            setSnackbarSeverity("error");
            setSnackbarMessage("Please enter a valid email address.");
            setSnackbarOpen(true);
            return;
        }

        try {
            await subscribe("hackillinois2027_interest", trimmed);
        } catch {
            track("newsletter_submitted", {
                location: "rsvp_declined",
                outcome: "error"
            });
            setSnackbarSeverity("error");
            setSnackbarMessage("We couldn't subscribe you. Please try again.");
            setSnackbarOpen(true);
            return;
        }
        track("newsletter_submitted", {
            location: "rsvp_declined",
            outcome: "success"
        });

        setSnackbarSeverity("success");
        setSnackbarMessage(
            "You're in! We'll send you HackIllinois updates soon ✨"
        );
        setSnackbarOpen(true);
    };

    const handleSnackbarClose = () => {
        setSnackbarOpen(false);
    };

    return (
        <>
            <Box
                sx={{
                    p: { xs: "2px", sm: "4px" },
                    borderRadius: "40px",
                    background:
                        "linear-gradient(90deg, #A315D6, #FDAB60, #A315D6)",
                    display: "inline-block",
                    width: "100%",
                    maxWidth: { xs: 360, sm: 520 } // smaller on mobile
                }}
            >
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "stretch",
                        borderRadius: "40px",
                        overflow: "hidden",
                        bgcolor: "#F7F7F7"
                    }}
                >
                    <TextField
                        value={email}
                        type="email"
                        onChange={e => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        variant="standard"
                        fullWidth
                        InputProps={{
                            disableUnderline: true,
                            sx: {
                                px: { xs: 1.75, sm: 3 },
                                py: { xs: 0.5, sm: 1 },
                                "& .MuiInputBase-input": {
                                    fontFamily: "Montserrat",
                                    fontSize: { xs: "14px", sm: "16px" },
                                    color: "#555555",
                                    "&::placeholder": {
                                        color: "#B0B0B0",
                                        opacity: 1
                                    }
                                }
                            }
                        }}
                    />

                    <Button
                        onClick={handleSubscribeClick}
                        disableElevation
                        sx={{
                            borderRadius: "40px",
                            px: { xs: 4, sm: 8 },
                            minWidth: { xs: 110, sm: 140 },
                            fontWeight: 800,
                            fontSize: { xs: "14px", sm: "16px" },
                            fontFamily: "Tsukimi Rounded",
                            textTransform: "uppercase",
                            color: "white",
                            backgroundImage:
                                "linear-gradient(120deg, #401A79 0%, #401A79 30%, #653089 30%, #653089 53%, #401A79 53%, #401A79 100%)",
                            backgroundSize: "150% 100%",
                            backgroundPosition: "50% 0%",
                            transition: "background-position 0.5s ease",
                            whiteSpace: "nowrap",
                            "&:hover": {
                                backgroundPosition: "-20% 0%",
                                backgroundImage:
                                    "linear-gradient(120deg, #401A79 0%, #401A79 30%, #653089 30%, #653089 53%, #401A79 53%, #401A79 100%)"
                            }
                        }}
                    >
                        SUBSCRIBE
                    </Button>
                </Box>
            </Box>

            {/* Inline status area with reserved space */}
            <Box
                sx={{
                    mt: 1.5,
                    minHeight: 48,
                    display: "flex",
                    alignItems: "center"
                }}
            >
                {snackbarOpen && (
                    <Alert
                        onClose={handleSnackbarClose}
                        severity={snackbarSeverity}
                        variant="outlined"
                        sx={{
                            bgcolor: "#FFFFFF",
                            color: "#401A79",
                            borderColor:
                                snackbarSeverity === "error"
                                    ? "#F48B82"
                                    : "#D3C3FF",
                            fontFamily: "Montserrat",
                            fontSize: "14px",
                            width: "100%",
                            maxWidth: { xs: 360, sm: 520 }
                        }}
                    >
                        {snackbarMessage}
                    </Alert>
                )}
            </Box>
        </>
    );
};

export default NewsletterSubscription;
