"use client";

import { oswald } from "@/theme/fonts";
import { trackClick } from "@/util/analytics";
import { Box, Button } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import {
    drawTicketFrame,
    loadTicketArt,
    TICKET_HEIGHT,
    TICKET_WIDTH,
    type TicketArt
} from "./drawTicket";
import { makeTicketImage, makeTicketVideo } from "./exportTicket";

const download = (blob: Blob, file: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

type TicketShareProps = { name: string; buttonSx: object };

/** The hacker's own train ticket, playing, with buttons to save it. */
const TicketShare = ({ name, buttonSx }: TicketShareProps) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [art, setArt] = useState<TicketArt | null>(null);
    const [progress, setProgress] = useState<number | null>(null);
    const [message, setMessage] = useState("");
    const passenger = (name || "Hacker").toLocaleUpperCase("en-US");

    useEffect(() => {
        let gone = false;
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
        const still = window.matchMedia("(prefers-reduced-motion: reduce)");
        let request = 0;
        let visible = true;
        let start: number | null = null;

        const draw = (now: number) => {
            start ??= now;
            const width = Math.min(
                TICKET_WIDTH,
                Math.round(canvas.clientWidth * window.devicePixelRatio)
            );
            if (canvas.width !== width) {
                canvas.width = width;
                canvas.height = Math.round(
                    (width * TICKET_HEIGHT) / TICKET_WIDTH
                );
            }
            const scale = canvas.width / TICKET_WIDTH;
            ctx.setTransform(scale, 0, 0, scale, 0, 0);
            const t = still.matches ? 0 : (now - start) / 1000;
            drawTicketFrame(ctx, art, t, passenger);
            request = visible ? requestAnimationFrame(draw) : 0;
        };
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible && !request) request = requestAnimationFrame(draw);
        });
        request = requestAnimationFrame(draw);
        observer.observe(canvas);
        return () => {
            cancelAnimationFrame(request);
            observer.disconnect();
        };
    }, [art, busy, passenger]);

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
                    mb: 2,
                    borderRadius: 2,
                    background: "linear-gradient(#F9B02F 50%, #D63A26)"
                }}
            />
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
