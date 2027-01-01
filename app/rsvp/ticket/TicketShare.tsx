"use client";

import { oswald } from "@/theme/fonts";
import { trackClick } from "@/util/analytics";
import ReplayIcon from "@mui/icons-material/Replay";
import { Box, Button, IconButton } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import {
    drawTicketFrame,
    loadTicketArt,
    TICKET_DURATION,
    TICKET_HEIGHT,
    TICKET_WIDTH,
    type TicketArt
} from "./drawTicket";
import { makeTicketImage, makeTicketVideo } from "./exportTicket";

const MAX_PREVIEW_WIDTH = 2160;

const download = (blob: Blob, file: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

type TicketShareProps = { name: string; buttonSx: object };

/** The hacker's own train ticket, which plays once, with buttons to save it. */
const TicketShare = ({ name, buttonSx }: TicketShareProps) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [art, setArt] = useState<TicketArt | null>(null);
    const [progress, setProgress] = useState<number | null>(null);
    const [message, setMessage] = useState("");
    const [playing, setPlaying] = useState(true);
    const timeRef = useRef(0);
    const passenger = (name || "Hacker").toLocaleUpperCase("en-US");

    useEffect(() => {
        let gone = false;
        // With reduced motion it plays only when asked to.
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setPlaying(false);
        }
        loadTicketArt(oswald.style.fontFamily)
            .then(loaded => !gone && setArt(loaded))
            .catch(error => {
                console.error("Error loading the ticket:", error);
                if (!gone) {
                    setMessage("Couldn't load your ticket. Reload the page.");
                }
            });
        return () => {
            gone = true;
        };
    }, []);

    const busy = progress !== null;
    useEffect(() => {
        const canvas = canvasRef.current;
        // The video uses the same scratch canvases, so the preview waits.
        if (!art || !canvas || busy) return;
        const ctx = canvas.getContext("2d")!;
        let request = 0;
        let last: number | null = null;

        const draw = (now: number) => {
            // At least two pixels per point keeps the small print sharp.
            const width = Math.min(
                MAX_PREVIEW_WIDTH,
                Math.round(
                    canvas.clientWidth * Math.max(2, window.devicePixelRatio)
                )
            );
            if (canvas.width !== width) {
                canvas.width = width;
                canvas.height = Math.round(
                    (width * TICKET_HEIGHT) / TICKET_WIDTH
                );
            }
            const scale = canvas.width / TICKET_WIDTH;
            ctx.setTransform(scale, 0, 0, scale, 0, 0);
            if (playing && last !== null) {
                timeRef.current += (now - last) / 1000;
            }
            last = now;
            const over = !playing || timeRef.current >= TICKET_DURATION;
            // The finished ticket is the first frame.
            drawTicketFrame(ctx, art, over ? 0 : timeRef.current, passenger);
            request = 0;
            if (over) setPlaying(false);
            else request = requestAnimationFrame(draw);
        };
        // It plays only while it is on screen.
        const observer = new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(request);
            last = null;
            if (entry.isIntersecting) request = requestAnimationFrame(draw);
        });
        const redraw = () => {
            if (!request) request = requestAnimationFrame(draw);
        };
        observer.observe(canvas);
        window.addEventListener("resize", redraw);
        return () => {
            cancelAnimationFrame(request);
            observer.disconnect();
            window.removeEventListener("resize", redraw);
        };
    }, [art, busy, passenger, playing]);

    const replay = () => {
        timeRef.current = 0;
        setPlaying(true);
    };

    const saveVideo = async () => {
        if (!art || busy) return;
        setMessage("");
        setProgress(0);
        try {
            const video = await makeTicketVideo(art, passenger, setProgress);
            download(video, "hackillinois-2027-ticket.mp4");
            setMessage("Video saved! Add it to your LinkedIn post.");
        } catch (error) {
            console.error("Error making the ticket video:", error);
            setMessage(
                "This browser can't make the video. Download the image, or try Chrome."
            );
        } finally {
            setProgress(null);
        }
    };

    const saveImage = async () => {
        if (!art || busy) return;
        try {
            download(
                await makeTicketImage(art, passenger),
                "hackillinois-2027-ticket.png"
            );
            setMessage("Image saved! Add it to your LinkedIn post.");
        } catch (error) {
            console.error("Error making the ticket image:", error);
            setMessage("Couldn't make the image. Please try again.");
        }
    };

    return (
        <Box>
            <Box sx={{ position: "relative", mb: 2 }}>
                <Box
                    component="canvas"
                    ref={canvasRef}
                    role="img"
                    aria-label={`HackIllinois 2027 train ticket for ${passenger}, February 26 to 28, Champaign, Illinois`}
                    width={TICKET_WIDTH}
                    height={TICKET_HEIGHT}
                    sx={{
                        display: "block",
                        width: "100%",
                        height: "auto",
                        aspectRatio: `${TICKET_WIDTH} / ${TICKET_HEIGHT}`,
                        borderRadius: 2,
                        background: "linear-gradient(#F9B02F 50%, #D63A26)"
                    }}
                />
                {art && !playing && !busy && (
                    <IconButton
                        aria-label="Replay"
                        onClick={replay}
                        sx={{
                            position: "absolute",
                            right: 12,
                            bottom: 12,
                            width: 48,
                            height: 48,
                            color: "#FFF",
                            backgroundColor: "rgba(60, 12, 10, 0.72)",
                            transition:
                                "transform 160ms ease-out, background-color 160ms ease-out",
                            "@media (prefers-reduced-motion: no-preference)": {
                                animation:
                                    "replayIn 260ms cubic-bezier(0.34, 1.56, 0.64, 1)",
                                "@keyframes replayIn": {
                                    from: {
                                        opacity: 0,
                                        transform: "scale(0.5) rotate(90deg)"
                                    }
                                }
                            },
                            "&:hover": {
                                backgroundColor: "rgba(60, 12, 10, 0.9)"
                            },
                            "&:active": { transform: "scale(0.92)" }
                        }}
                    >
                        <ReplayIcon />
                    </IconButton>
                )}
            </Box>
            <Box
                sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "center",
                    gap: 2
                }}
            >
                <Button
                    variant="outlined"
                    disabled={!art || busy}
                    onClick={saveVideo}
                    sx={{
                        ...buttonSx,
                        fontVariantNumeric: "tabular-nums",
                        "&.Mui-disabled": {
                            color: "rgba(255, 255, 255, 0.8)",
                            borderColor: "rgba(255, 255, 255, 0.5)"
                        }
                    }}
                    {...trackClick("rsvp_download_video")}
                >
                    {busy
                        ? `Making video ${Math.round(progress * 100)}%`
                        : "Download video"}
                </Button>
                <Button
                    variant="outlined"
                    disabled={!art || busy}
                    onClick={saveImage}
                    sx={{
                        ...buttonSx,
                        "&.Mui-disabled": {
                            color: "rgba(255, 255, 255, 0.5)",
                            borderColor: "rgba(255, 255, 255, 0.3)"
                        }
                    }}
                    {...trackClick("rsvp_download_image")}
                >
                    Download image
                </Button>
            </Box>
            <Box role="status" sx={{ mt: 1, minHeight: 24 }}>
                {message}
            </Box>
        </Box>
    );
};

export default TicketShare;
