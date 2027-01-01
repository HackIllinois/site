import {
    drawTicketFrame,
    isFastMoment,
    TICKET_DURATION,
    TICKET_HEIGHT,
    TICKET_WIDTH,
    type TicketArt
} from "./drawTicket";

const FPS = 30;
/** Pictures blended into one frame while things move fast. */
const BLUR_STEPS = 14;

/** A canvas that is `scale` times the size of the drawing. */
const makeCanvas = (scale: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = TICKET_WIDTH * scale;
    canvas.height = TICKET_HEIGHT * scale;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(scale, scale);
    return { canvas, ctx };
};

/** The finished ticket as a PNG. */
export const makeTicketImage = (art: TicketArt, name: string) => {
    const { canvas, ctx } = makeCanvas(2);
    drawTicketFrame(ctx, art, 0, name);
    return new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
            blob =>
                blob ? resolve(blob) : reject(new Error("No image was made")),
            "image/png"
        )
    );
};

/**
 * The ticket animation as an MP4 (H.264, which LinkedIn accepts). The browser
 * makes it, so the name never leaves the page. Throws where the browser has no
 * H.264 encoder.
 */
export const makeTicketVideo = async (
    art: TicketArt,
    name: string,
    onProgress: (done: number) => void
) => {
    const {
        BufferTarget,
        canEncodeVideo,
        CanvasSource,
        Mp4OutputFormat,
        Output
    } = await import("mediabunny");
    const bitrate = 20_000_000;
    // 1920 x 1440 where the browser can, otherwise 1440 x 1080.
    const large = await canEncodeVideo("avc", {
        width: (TICKET_WIDTH * 4) / 3,
        height: (TICKET_HEIGHT * 4) / 3,
        bitrate
    });
    const scale = large ? 4 / 3 : 1;
    const { canvas, ctx } = makeCanvas(scale);
    const step = makeCanvas(scale);

    const output = new Output({
        format: new Mp4OutputFormat({ fastStart: "in-memory" }),
        target: new BufferTarget()
    });
    const source = new CanvasSource(canvas, {
        codec: "avc",
        bitrate,
        keyFrameInterval: 2
    });
    output.addVideoTrack(source, { frameRate: FPS });

    try {
        await output.start();
        const frames = TICKET_DURATION * FPS;
        for (let frame = 0; frame < frames; frame++) {
            const t = frame / FPS;
            if (isFastMoment(t)) {
                for (let i = 0; i < BLUR_STEPS; i++) {
                    const offset = (i / BLUR_STEPS) * (0.5 / FPS);
                    drawTicketFrame(step.ctx, art, t + offset, name);
                    ctx.globalAlpha = 1 / (i + 1);
                    ctx.drawImage(
                        step.canvas,
                        0,
                        0,
                        TICKET_WIDTH,
                        TICKET_HEIGHT
                    );
                }
                ctx.globalAlpha = 1;
            } else {
                drawTicketFrame(ctx, art, t, name);
            }
            await source.add(t, 1 / FPS);
            onProgress((frame + 1) / frames);
            // Lets the page show the progress.
            if (frame % 6 === 0) {
                await new Promise(resolve => setTimeout(resolve, 0));
            }
        }
        await output.finalize();
    } catch (error) {
        await output.cancel().catch(() => {});
        throw error;
    }
    return new Blob([output.target.buffer!], { type: "video/mp4" });
};
