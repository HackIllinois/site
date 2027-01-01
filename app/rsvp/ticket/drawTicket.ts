/**
 * The animated RSVP ticket, drawn on a canvas so that the preview and the
 * downloaded video come from the same code. Every frame depends only on the
 * time and the passenger name. It starts and ends on the finished design, so
 * the video has a good cover and can loop.
 */
export const TICKET_WIDTH = 1440;
export const TICKET_HEIGHT = 1080;
/** Length of the animation, in seconds. */
export const TICKET_DURATION = 8;
/** The part with fast movement, which the video blurs. */
export const isFastMoment = (t: number) => t > 0.5 && t < 2.9;

type Ctx = CanvasRenderingContext2D;
type Sprite = HTMLImageElement | HTMLCanvasElement;

export type TicketArt = {
    orange: Sprite;
    hummingbird: Sprite;
    blue: Sprite;
    yellow: Sprite;
    /** The longhorn logo in each color the branding iron goes through. */
    brandHot: Sprite;
    brandWarm: Sprite;
    brandCool: Sprite;
    labelFont: string;
    /** Scratch canvases: the flying ticket is drawn flat, then tilted. */
    front: HTMLCanvasElement;
    back: HTMLCanvasElement;
};

const DISPLAY = '"Ultra", Georgia, serif';
const MAROON = "#6E1212";
const INK = "#73261A";
const PAPER = "#E8D8AC";
const RUST = "#A95233";

// The ticket, in canvas pixels.
const TX = 128;
const TY = 408;
const TW = 1184;
const TH = 410;
const STUB = 860;
const HEADER = 84;

// When each beat happens, in seconds.
const TRAIN_IN = 0.55;
const TRAIN_OUT = 2.15;
const TOSS = 1.72;
const SLAM = 2.85;
const DATE = 3.0;
const TITLE = 3.1;
const NAME = 3.7;
const MINI_TRAIN = 4.25;
const HOP = 4.75;
const BRAND = 5.55;
const TAGLINE = [6.0, 6.2, 6.4];
const SHEEN = 6.85;
const SUNSET_END = 5.5;

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
/** How far t is between two moments, from 0 to 1. */
const span = (t: number, from: number, to: number) =>
    clamp((t - from) / (to - from));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const easeIn = (p: number) => p * p * p;
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const easeInOut = (p: number) =>
    p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
const easeSine = (p: number) => (1 - Math.cos(p * Math.PI)) / 2;
const easeOutBack = (p: number, s = 1.7) =>
    1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2;
/** A wobble that starts at 1 and dies out after an impact. */
const ring = (dt: number, speed = 26, decay = 7) =>
    dt < 0 ? 0 : Math.cos(dt * speed) * Math.exp(-dt * decay);
/** A random number from 0 to 1 that is the same on every frame. */
const rand = (seed: number) => {
    const x = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
    return x - Math.floor(x);
};

/** Runs a drawing with its own transform and opacity. */
const at = (
    ctx: Ctx,
    o: { x?: number; y?: number; r?: number; sx?: number; sy?: number },
    draw: () => void,
    alpha = 1
) => {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, alpha);
    ctx.translate(o.x ?? 0, o.y ?? 0);
    ctx.rotate(o.r ?? 0);
    ctx.scale(o.sx ?? 1, o.sy ?? o.sx ?? 1);
    draw();
    ctx.restore();
};

const poly = (ctx: Ctx, fill: string, points: number[]) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) {
        ctx.lineTo(points[i], points[i + 1]);
    }
    ctx.fill();
};

const circle = (ctx: Ctx, fill: string, x: number, y: number, r: number) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    ctx.fill();
};

const box = (
    ctx: Ctx,
    fill: string,
    x: number,
    y: number,
    w: number,
    h: number,
    r = 0
) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
};

/** Sets the font so that the text is exactly `width` wide. */
const fitFont = (
    ctx: Ctx,
    text: string,
    family: string,
    width: number,
    max = Infinity
) => {
    ctx.font = `100px ${family}`;
    const size = Math.min(max, (width / ctx.measureText(text).width) * 100);
    ctx.font = `${size}px ${family}`;
    return size;
};

const glow = (
    ctx: Ctx,
    x: number,
    y: number,
    r: number,
    color: string,
    alpha: number
) => {
    if (alpha <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${color}, ${alpha})`);
    g.addColorStop(0.4, `rgba(${color}, ${alpha * 0.4})`);
    g.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
};

/** Sparks that burst from a point and fall. */
const sparks = (
    ctx: Ctx,
    x: number,
    y: number,
    dt: number,
    o: { count: number; speed: number; seed: number; life?: number }
) => {
    const life = o.life ?? 0.7;
    if (dt < 0 || dt > life) return;
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < o.count; i++) {
        const k = o.seed + i * 3;
        const end = life * (0.45 + 0.55 * rand(k));
        if (dt > end) continue;
        const a = -Math.PI * rand(k + 1) * 1.3 + 0.15 * Math.PI;
        const v = o.speed * (0.35 + 0.65 * rand(k + 2));
        const px = (s: number) => x + Math.cos(a) * v * s;
        const py = (s: number) => y + Math.sin(a) * v * s + 900 * s * s;
        const left = 1 - dt / end;
        ctx.strokeStyle = left > 0.5 ? "#FFF6C9" : "#FF8A1F";
        ctx.lineWidth = 2 + 5 * left;
        ctx.beginPath();
        ctx.moveTo(px(Math.max(0, dt - 0.035)), py(Math.max(0, dt - 0.035)));
        ctx.lineTo(px(dt), py(dt));
        ctx.stroke();
    }
    ctx.restore();
};

/* ------------------------------ The desert ------------------------------ */

const drawSky = (ctx: Ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, TICKET_HEIGHT);
    g.addColorStop(0, "#F9B02F");
    g.addColorStop(0.5, "#F8AC2E");
    g.addColorStop(0.78, "#E4702B");
    g.addColorStop(1, "#D63A26");
    ctx.fillStyle = g;
    ctx.fillRect(-60, -60, TICKET_WIDTH + 120, TICKET_HEIGHT + 120);
};

const drawDesert = (ctx: Ctx, t: number) => {
    if (t < 0.5 || t > SUNSET_END) return;
    // The land rises while the train comes. Then the camera slowly tilts back
    // up: what is near leaves first, and the sun sets last.
    const up = (delay: number) =>
        easeOutBack(span(t, 0.5 + delay, 1.25 + delay), 1.1) *
        (1 - easeSine(span(t, 3.0, SUNSET_END - delay * 7)));

    const sun = up(0);
    at(ctx, { x: 720, y: mix(1500, 640, sun) }, () => {
        // The light fades with the sun, so nothing is left to vanish.
        const light = clamp(sun) ** 1.5;
        ctx.save();
        ctx.globalAlpha *= light;
        ctx.rotate(t * 0.12);
        for (let i = 0; i < 18; i++) {
            ctx.rotate((Math.PI * 2) / 18);
            poly(
                ctx,
                "rgba(255, 226, 138, 0.28)",
                [0, 0, -70, -1100, 70, -1100]
            );
        }
        ctx.restore();
        glow(ctx, 0, 0, 620, "255, 214, 110", 0.75 * light);
        circle(ctx, "#EE4A12", 0, 0, 330);
        circle(ctx, "#F2601B", 0, 0, 296);
    });

    at(ctx, { y: mix(620, 0, up(0.06)) }, () => {
        poly(
            ctx,
            "#D9582B",
            [
                -80, 760, -80, 590, 90, 560, 150, 610, 300, 596, 360, 690, 470,
                700, 520, 780, 930, 780, 985, 660, 1120, 640, 1170, 570, 1330,
                556, 1400, 600, 1520, 590, 1520, 900, -80, 900
            ]
        );
        poly(
            ctx,
            "#F08A3C",
            [
                -80, 590, 90, 560, 150, 610, 300, 596, 290, 624, 140, 640, -80,
                626
            ]
        );
        poly(
            ctx,
            "#F08A3C",
            [
                1120, 640, 1170, 570, 1330, 556, 1400, 600, 1520, 590, 1520,
                624, 1390, 632, 1320, 590, 1190, 606, 1140, 668
            ]
        );
    });
    at(ctx, { y: mix(620, 0, up(0.12)) }, () => {
        poly(
            ctx,
            "#A5301F",
            [
                -80, 980, -80, 690, 40, 672, 130, 730, 190, 820, 320, 850, 380,
                900, 1060, 900, 1130, 836, 1250, 800, 1290, 716, 1420, 690,
                1520, 720, 1520, 980
            ]
        );
        poly(
            ctx,
            "#7C1F1A",
            [40, 672, 130, 730, 190, 820, 320, 850, 380, 900, 130, 900, 90, 780]
        );
        poly(
            ctx,
            "#7C1F1A",
            [1290, 716, 1420, 690, 1520, 720, 1520, 900, 1330, 900, 1350, 790]
        );
    });
    at(ctx, { y: mix(620, 0, up(0.18)) }, () => {
        box(ctx, "#C4512F", -80, 880, 1600, 900);
        box(ctx, "#B04428", -80, 880, 1600, 26);
        // Track.
        for (let x = -60; x < 1520; x += 64) {
            box(ctx, "#4B1B17", x, 972, 38, 18, 3);
        }
        box(ctx, "#2A1A1D", -80, 962, 1600, 10);
        for (const [x, s] of [
            [150, 1],
            [1310, 0.8]
        ]) {
            at(ctx, { x, y: 1060, sx: s }, () => {
                box(ctx, "#5E7F56", -20, -150, 40, 190, 20);
                box(ctx, "#5E7F56", -70, -96, 60, 24, 12);
                box(ctx, "#5E7F56", -70, -136, 24, 60, 12);
                box(ctx, "#5E7F56", 10, -66, 60, 24, 12);
                box(ctx, "#5E7F56", 46, -112, 24, 68, 12);
                box(ctx, "#789A69", -10, -140, 7, 170, 4);
            });
        }
    });
};

/* ------------------------------- The train ------------------------------ */

const CAR = 420;

const wheel = (ctx: Ctx, x: number, y: number, r: number, turn: number) =>
    at(ctx, { x, y, r: turn }, () => {
        circle(ctx, "#2B2326", 0, 0, r);
        ctx.strokeStyle = "#5A4747";
        ctx.lineWidth = r * 0.14;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI) / 3;
            ctx.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7);
            ctx.lineTo(-Math.cos(a) * r * 0.7, -Math.sin(a) * r * 0.7);
        }
        ctx.stroke();
        circle(ctx, "#5A4747", 0, 0, r * 0.2);
    });

/** One car of the travel page's train: 400 wide, standing on y = 0. */
const drawCar = (ctx: Ctx, turn: number, coupled: boolean) => {
    if (coupled) box(ctx, "#3A2B2C", 380, -128, 90, 58);
    // Roof.
    box(ctx, "#22232B", 24, -322, 22, 40);
    box(ctx, "#22232B", 232, -322, 22, 40);
    poly(
        ctx,
        "#22232B",
        [14, -296, 364, -296, 394, -254, 384, -240, 6, -240, 2, -276]
    );
    poly(ctx, "#3F2E30", [30, -272, 350, -272, 394, -254, 384, -240, 14, -240]);
    // Body.
    poly(ctx, "#7A2024", [0, -276, 16, -254, 404, -254, 386, -226, 18, -226]);
    poly(ctx, "#B5525C", [0, -276, 18, -250, 24, -50, 4, -66, 4, -230]);
    box(ctx, "#6B1C1D", 20, -228, 366, 182);
    box(ctx, "#8C3436", 20, -228, 366, 6);
    box(ctx, "#4A0E10", 20, -92, 366, 46);
    ctx.strokeStyle = "#96502C";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(34, -210, 338, 104, 26);
    ctx.stroke();
    for (const [x, w] of [
        [44, 74],
        [138, 104],
        [260, 104]
    ]) {
        box(ctx, "#C98A2C", x, -74, w, 8);
    }
    for (const x of [48, 142, 232, 334]) wheel(ctx, x, -28, 28, turn);
};

/** The engine: 560 wide, standing on y = 0. Its chimney is at (404, -344). */
const drawEngine = (ctx: Ctx, turn: number) => {
    // Cab.
    poly(ctx, "#22232B", [0, -372, 222, -372, 240, -336, -14, -336]);
    box(ctx, "#6B1C1D", 10, -338, 200, 290);
    box(ctx, "#F8C25A", 42, -302, 62, 84, 8);
    box(ctx, "#F8C25A", 120, -302, 62, 84, 8);
    box(ctx, "#8C3436", 10, -338, 200, 8);
    // Boiler.
    box(ctx, "#22232B", 196, -250, 300, 158, 26);
    box(ctx, "#3A3B47", 206, -240, 280, 26, 13);
    for (const x of [262, 352, 442]) box(ctx, "#C98A2C", x, -250, 12, 158);
    circle(ctx, "#3A3B47", 490, -171, 74);
    circle(ctx, "#C98A2C", 490, -171, 26);
    // Dome, chimney and lamp.
    box(ctx, "#C98A2C", 284, -286, 52, 52, 24);
    poly(ctx, "#22232B", [386, -250, 378, -322, 430, -322, 422, -250]);
    box(ctx, "#C98A2C", 364, -344, 80, 26, 8);
    box(ctx, "#C98A2C", 466, -284, 52, 48, 10);
    circle(ctx, "#FFF3C4", 514, -260, 20);
    // Frame, cowcatcher and wheels.
    box(ctx, "#4A0E10", 0, -98, 520, 44);
    box(ctx, "#C98A2C", 24, -80, 470, 7);
    poly(ctx, "#8C3436", [500, -98, 610, -6, 500, -6]);
    poly(ctx, "#6B1C1D", [500, -60, 560, -6, 500, -6]);
    wheel(ctx, 80, -52, 52, turn);
    wheel(ctx, 200, -52, 52, turn);
    wheel(ctx, 330, -34, 34, turn * 1.5);
    wheel(ctx, 424, -34, 34, turn * 1.5);
    const rod = Math.sin(turn) * 24;
    const lift = Math.cos(turn) * 24;
    ctx.strokeStyle = "#D8A23F";
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(80 - lift, -52 - rod);
    ctx.lineTo(200 - lift, -52 - rod);
    ctx.stroke();
};

const RAIL = 964;
const TRAIN_SCALE = 1.16;
const CARS = 3;
const TRAIN_LENGTH = (CARS * CAR + 20 + 610) * TRAIN_SCALE;

/** Where the front of the big train is. */
const trainFront = (t: number) =>
    mix(
        -60,
        TICKET_WIDTH + TRAIN_LENGTH + 60,
        (t - TRAIN_IN) / (TRAIN_OUT - TRAIN_IN)
    );
/** When the front of the big train reaches x. */
const trainHits = (x: number) =>
    TRAIN_IN +
    ((x + 60) / (TICKET_WIDTH + TRAIN_LENGTH + 120)) * (TRAIN_OUT - TRAIN_IN);

const drawBigTrain = (ctx: Ctx, t: number) => {
    if (t < TRAIN_IN || t > TRAIN_OUT) return;
    const front = trainFront(t);
    const left = front - TRAIN_LENGTH;
    const turn = front / 60;
    const bounce = (i: number) => Math.sin(t * 46 + i * 1.9) * 5;
    for (let i = 0; i < CARS; i++) {
        at(
            ctx,
            {
                x: left + i * CAR * TRAIN_SCALE,
                y: RAIL + bounce(i),
                sx: TRAIN_SCALE
            },
            () => drawCar(ctx, turn, true)
        );
    }
    at(
        ctx,
        {
            x: left + (CARS * CAR + 20) * TRAIN_SCALE,
            y: RAIL + bounce(CARS),
            sx: TRAIN_SCALE
        },
        () => {
            drawEngine(ctx, turn);
            // Headlight beam.
            const beam = ctx.createLinearGradient(520, 0, 1250, 0);
            beam.addColorStop(0, "rgba(255, 240, 180, 0.75)");
            beam.addColorStop(1, "rgba(255, 240, 180, 0)");
            ctx.fillStyle = beam;
            ctx.beginPath();
            ctx.moveTo(520, -272);
            ctx.lineTo(1250, -420);
            ctx.lineTo(1250, -60);
            ctx.lineTo(520, -248);
            ctx.fill();
        }
    );
};

/** Steam from the chimney and dust from the wheels. */
const drawTrainSmoke = (ctx: Ctx, t: number, front: boolean) => {
    const count = 56;
    for (let i = 0; i < count; i++) {
        const born = mix(TRAIN_IN - 0.05, TRAIN_OUT - 0.55, i / count);
        const dt = t - born;
        const steam = i % 2 === 0;
        const life = 0.9 + rand(i) * 0.5;
        if (dt < 0 || dt > life || steam === front) continue;
        const p = dt / life;
        const grow = easeOut(p);
        const x = steam
            ? trainFront(born) - 206 * TRAIN_SCALE + 260 * grow
            : trainFront(born) - 300 * rand(i + 9) + 160 * grow;
        const y = steam
            ? RAIL - 360 * TRAIN_SCALE - grow * (150 + 190 * rand(i + 5))
            : RAIL + 30 - grow * 90 * rand(i + 5);
        const r = (steam ? 46 + 120 * grow : 30 + 100 * grow) * (1 - easeIn(p));
        circle(
            ctx,
            steam
                ? i % 4 === 0
                    ? "#FFF0CF"
                    : "#FBDDA6"
                : i % 4 === 1
                  ? "#E59A5C"
                  : "#D67C45",
            x,
            y,
            r
        );
    }
};

/* ------------------------------ The ticket ------------------------------ */

const ticketShape = (ctx: Ctx) => {
    ctx.beginPath();
    ctx.roundRect(0, 0, STUB, TH, 44);
    ctx.roundRect(STUB, 0, TW - STUB, TH, 44);
};

const star = (ctx: Ctx, x: number, y: number, r: number, tips: number) => {
    ctx.beginPath();
    for (let i = 0; i < tips * 2; i++) {
        const a = (i * Math.PI) / tips - Math.PI / 2;
        const d = i % 2 ? r * 0.5 : r;
        ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fill();
};

const drawName = (ctx: Ctx, name: string, t: number) => {
    fitFont(ctx, name, DISPLAY, 448, 41);
    const width = ctx.measureText(name).width;
    const resting = t < 2;
    const p = resting ? 1 : span(t, NAME, NAME + 0.75);
    if (p <= 0) return;
    const edge = 94 + width * p;
    ctx.save();
    ctx.beginPath();
    ctx.rect(80, 160, edge - 80, 80);
    ctx.clip();
    ctx.fillStyle = INK;
    ctx.fillText(name, 94, 212);
    // The newest letters are still hot.
    const heat = resting ? 0 : 1 - span(t, NAME + 0.75, NAME + 1.25);
    if (heat > 0) {
        const g = ctx.createLinearGradient(edge - 170, 0, edge, 0);
        g.addColorStop(0, "rgba(255, 90, 20, 0)");
        g.addColorStop(0.55, `rgba(255, 110, 20, ${heat})`);
        g.addColorStop(1, `rgba(255, 236, 160, ${heat})`);
        ctx.fillStyle = g;
        ctx.fillText(name, 94, 212);
    }
    ctx.restore();
    if (p < 1) glow(ctx, edge, 196, 90, "255, 170, 50", 0.95);
    for (let i = 0; i < 8; i++) {
        sparks(ctx, 94 + (i * width) / 8, 196, t - NAME - (i * 0.75) / 8, {
            count: 7,
            speed: 430,
            seed: i * 50,
            life: 0.45
        });
    }
};

const drawMiniTrain = (ctx: Ctx, t: number) => {
    const scale = 0.252;
    const resting = t < 2;
    if (!resting && t < MINI_TRAIN) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, HEADER, STUB, TH - HEADER);
    ctx.clip();
    for (let i = 0; i < 4; i++) {
        const home = 92 + i * 117;
        // The front car stops first and the rest bump into it.
        const begin = MINI_TRAIN + (3 - i) * 0.05;
        const p = resting ? 1 : span(t, begin, begin + 0.8);
        const x = mix(home - 620, home, easeOutBack(p, 0.9));
        const hop =
            p > 0 && p < 1 ? Math.abs(Math.sin(t * 34 + i)) * 3 * (1 - p) : 0;
        at(ctx, { x, y: 319 - hop, sx: scale }, () =>
            drawCar(ctx, (x - home) / 7, i < 3)
        );
    }
    ctx.restore();
};

/** The ticket, flat, with its top left corner at the origin. */
const drawTicketFace = (ctx: Ctx, art: TicketArt, t: number, name: string) => {
    const label = (size: number) =>
        (ctx.font = `600 ${size}px ${art.labelFont}`);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.save();
    ticketShape(ctx);
    ctx.clip();
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, TW, TH);
    ctx.fillStyle = RUST;
    ctx.fillRect(0, 0, TW, HEADER);
    ctx.fillStyle = "#DDB48C";
    ctx.fillRect(0, 361, STUB, 6);
    ctx.restore();

    ctx.fillStyle = PAPER;
    fitFont(ctx, "HackIllinois 2027", DISPLAY, 476);
    ctx.fillText("HackIllinois 2027", 190, 60);
    fitFont(ctx, "TICKET", DISPLAY, 198);
    ctx.fillText("TICKET", 926, 60);

    ctx.fillStyle = INK;
    label(29);
    ctx.fillText("PASSENGER", 96, 160);
    const starX = 96 + ctx.measureText("PASSENGER").width + 27;
    ctx.fillText("ARRIVAL", 578, 170);
    ctx.fillText("Champaign, IL", 578, 214);
    ctx.fillText("February 26th - 28th", 578, 258);
    ctx.fillText("2027", 578, 302);
    label(21);
    ctx.fillText("BOARDING PASS", 96, 396);
    ctx.fillText("SINCE 2013", 414, 396);
    ctx.fillText("ADMIT ONE", 702, 396);
    ctx.fillStyle = "#A8740F";
    star(ctx, starX, 149, 21, 6);

    drawName(ctx, name, t);
    drawMiniTrain(ctx, t);

    // The branding iron.
    const bx = 909;
    const by = 107;
    const resting = t < 2;
    const dt = t - BRAND;
    if (resting || dt >= 0) {
        const cool = resting ? 1 : easeOut(span(dt, 0.1, 1.15));
        ctx.drawImage(art.brandCool, bx, by, 235, 255);
        if (cool < 1) {
            ctx.globalAlpha = clamp((1 - cool) * 1.6);
            ctx.drawImage(art.brandWarm, bx, by, 235, 255);
            ctx.globalAlpha = clamp(1 - cool * 2.4);
            ctx.drawImage(art.brandHot, bx, by, 235, 255);
            ctx.globalAlpha = 1;
        }
    } else if (t > BRAND - 0.28) {
        // The iron comes down, glowing.
        const p = easeIn(span(t, BRAND - 0.28, BRAND));
        at(
            ctx,
            { x: bx + 117, y: by + 128, sx: mix(2.3, 1, p), r: (1 - p) * 0.2 },
            () => ctx.drawImage(art.brandHot, -117, -128, 235, 255),
            p * 1.4
        );
    }

    // Light slides over the finished ticket.
    const shine = span(t, SHEEN, SHEEN + 0.7);
    if (shine > 0 && shine < 1) {
        ctx.save();
        ticketShape(ctx);
        ctx.clip();
        const x = mix(-300, TW + 300, easeInOut(shine));
        const g = ctx.createLinearGradient(x - 130, 0, x + 130, 60);
        g.addColorStop(0, "rgba(255, 250, 225, 0)");
        g.addColorStop(0.5, "rgba(255, 250, 225, 0.75)");
        g.addColorStop(1, "rgba(255, 250, 225, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, TW, TH);
        ctx.restore();
    }

    // Perforation.
    ctx.strokeStyle = "#8C4434";
    ctx.lineWidth = 5;
    ctx.setLineDash([11, 9]);
    ctx.beginPath();
    ctx.moveTo(STUB, 30);
    ctx.lineTo(STUB, TH - 30);
    ctx.stroke();
    ctx.setLineDash([]);
};

const drawTicketBack = (ctx: Ctx, art: TicketArt) => {
    ticketShape(ctx);
    ctx.fillStyle = RUST;
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(24, 24, STUB - 48, TH - 48, 26);
    ctx.roundRect(STUB + 24, 24, TW - STUB - 48, TH - 48, 26);
    ctx.stroke();
    ctx.drawImage(art.brandCool, STUB / 2 - 140, 54, 280, 304);
};

/** Draws a flat picture turned up to 90 degrees around its long axis. */
const drawTilted = (
    ctx: Ctx,
    image: HTMLCanvasElement,
    angle: number,
    shade: number
) => {
    const strips = 82;
    const depth = 1500;
    const step = TH / strips;
    const project = (y: number) => {
        const s = depth / (depth + y * Math.sin(angle));
        return { s, y: y * Math.cos(angle) * s };
    };
    for (let i = 0; i < strips; i++) {
        const top = project(i * step - TH / 2);
        const bottom = project((i + 1) * step - TH / 2);
        const s = (top.s + bottom.s) / 2;
        // Strips overlap the one that is drawn next, so no gap shows.
        const overlap = i < strips - 1 ? 1.6 : 1;
        ctx.drawImage(
            image,
            0,
            (i * image.height) / strips,
            image.width,
            (image.height / strips) * overlap,
            (-TW / 2) * s,
            top.y,
            TW * s,
            (bottom.y - top.y) * overlap
        );
    }
    if (shade > 0) {
        const a = project(-TH / 2);
        const b = project(TH / 2);
        poly(ctx, `rgba(70, 14, 10, ${shade})`, [
            (-TW / 2) * a.s + 24,
            a.y,
            (TW / 2) * a.s - 24,
            a.y,
            (TW / 2) * b.s - 24,
            b.y,
            (-TW / 2) * b.s + 24,
            b.y
        ]);
    }
};

const clearScratch = (canvas: HTMLCanvasElement) => {
    const c = canvas.getContext("2d")!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.imageSmoothingQuality = "high";
    c.scale(canvas.width / TW, canvas.height / TH);
    return c;
};

const drawTicket = (ctx: Ctx, art: TicketArt, t: number, name: string) => {
    const cx = TX + TW / 2;
    const cy = TY + TH / 2;
    const hit = trainHits(300);

    if (t < hit) {
        // It braces while the ground shakes.
        const brace = easeInOut(span(t, 0.3, hit));
        at(
            ctx,
            {
                x: cx + 14 * brace,
                y: cy,
                r: -0.02 * brace,
                sx: 1 - 0.02 * brace
            },
            () => {
                ctx.translate(-TW / 2, -TH / 2);
                drawTicketFace(ctx, art, t, name);
            }
        );
        return;
    }

    const flying = (
        x: number,
        y: number,
        scale: number,
        roll: number,
        flip: number
    ) => {
        const facing = Math.cos(flip) > 0;
        // The art of the front is empty on its way in, so it can't jump.
        if (facing) {
            drawTicketFace(clearScratch(art.front), art, t, name);
        } else {
            drawTicketBack(clearScratch(art.back), art);
        }
        at(ctx, { x, y, r: roll, sx: scale }, () =>
            drawTilted(
                ctx,
                facing ? art.front : art.back,
                // The back is the same card seen after half a turn.
                facing ? flip : flip + Math.PI,
                0.34 * Math.abs(Math.sin(flip))
            )
        );
    };

    if (t < TOSS) {
        // The train knocks it up and away.
        const dt = t - hit;
        if (dt > 0.75) return;
        flying(
            cx + 1500 * dt,
            cy - 1500 * dt + 700 * dt * dt,
            1 - dt * 0.5,
            0.5 * dt,
            dt * 11
        );
        return;
    }
    if (t < SLAM) {
        // The last car throws it back: a big arc towards the camera.
        const p = span(t, TOSS, SLAM);
        const fall = easeIn(span(p, 0.72, 1));
        const x = mix(1560, cx, easeOut(p));
        const y = mix(560, cy, p) - Math.sin(p * Math.PI) * 300;
        flying(
            x,
            y,
            mix(mix(0.2, 1.36, easeOut(p)), 1, fall),
            mix(0.9, 0, easeOut(span(p, 0, 0.92))),
            (1 - easeOut(span(p, 0, 0.95))) * Math.PI * 5
        );
        return;
    }

    // Landed: squash, then small recoils from the stamp and the iron.
    const squash =
        0.1 * ring(t - SLAM) +
        0.035 * ring(t - BRAND, 30, 9) +
        0.014 * ring(t - HOP - 0.35, 30, 9);
    const tip = 0.02 * ring(t - BRAND, 22, 6) * (t >= BRAND ? 1 : 0);
    at(ctx, { x: cx, y: cy, r: tip, sx: 1 + squash, sy: 1 - squash }, () => {
        ctx.translate(-TW / 2, -TH / 2);
        drawTicketFace(ctx, art, t, name);
    });
};

/* --------------------------- Words on the sky --------------------------- */

/** A letter that the train knocks into the air, toward the camera. */
const thrown = (x: number, y: number, t: number, seed: number) => {
    const dt = Math.max(0, t - trainHits(x) + 0.03);
    return {
        x: x + dt * (700 + 800 * rand(seed)),
        y: y - dt * (1000 + 800 * rand(seed + 1)) + 500 * dt * dt,
        r: dt * (rand(seed + 2) - 0.35) * 16,
        sx: 1 + dt * 1.6
    };
};

/** Draws a line of text letter by letter: knocked out, then stamped back. */
const drawLine = (
    ctx: Ctx,
    o: {
        text: string;
        width: number;
        baseline: number;
        color: string;
        shadow?: string;
        seed: number;
        t: number;
        landsAt: (index: number) => number;
    }
) => {
    const size = fitFont(ctx, o.text, DISPLAY, o.width);
    const left = TICKET_WIDTH / 2 - o.width / 2;
    const middle = size * 0.36;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const letters = [...o.text].map((letter, i, all) => {
        const before = ctx.measureText(all.slice(0, i).join("")).width;
        const own = ctx.measureText(letter).width;
        const x = left + before + own / 2;
        const y = o.baseline - middle;
        if (o.t < 2) {
            const place = thrown(x, y, o.t, o.seed + i * 5);
            return { letter, alpha: 1, sy: place.sx, ...place };
        }
        const land = o.landsAt(i);
        const p = span(o.t, land - 0.16, land);
        const squash = p < 1 ? 0 : 0.28 * ring(o.t - land, 24, 9);
        const scale = mix(2.6, 1, easeIn(p));
        return {
            letter,
            x,
            y: y - (1 - easeIn(p)) * 60 + squash * middle,
            r: (1 - p) * (rand(o.seed + i) - 0.5) * 0.7,
            sx: scale * (1 + squash * 0.7),
            sy: scale * (1 - squash),
            alpha: p * 1.6
        };
    });
    const pass = (fill: string, dx: number, dy: number) => {
        ctx.fillStyle = fill;
        for (const l of letters) {
            at(
                ctx,
                { x: l.x + dx, y: l.y + dy, r: l.r, sx: l.sx, sy: l.sy },
                () => ctx.fillText(l.letter, 0, middle),
                l.alpha
            );
        }
    };
    if (o.shadow) {
        for (let d = 15; d > 0; d -= 1.5) pass(o.shadow, d * 0.8, d);
    }
    pass(o.color, 0, 0);
};

const drawWords = (ctx: Ctx, t: number) => {
    drawLine(ctx, {
        text: "Feb 26 - 28, 2027",
        width: 519,
        baseline: 208,
        color: MAROON,
        seed: 40,
        t,
        landsAt: i => DATE + i * 0.016
    });
    drawLine(ctx, {
        text: "HackIllinois",
        width: 812,
        baseline: 316,
        color: "#FFF",
        shadow: "#B85716",
        seed: 400,
        t,
        landsAt: i => TITLE + 0.12 + i * 0.045
    });
    const tagline = "FORGE YOUR FRONTIER";
    drawLine(ctx, {
        text: tagline,
        width: 756,
        baseline: 950,
        color: MAROON,
        seed: 900,
        t,
        landsAt: i => TAGLINE[tagline.slice(0, i).split(" ").length - 1]
    });
};

/* ----------------------------- The characters ---------------------------- */

const drawCharacters = (ctx: Ctx, art: TicketArt, t: number) => {
    // x and y are where the feet stand on the finished ticket.
    const cast = [
        { art: art.orange, x: 236, y: 510, h: 80, r: 0, car: 0, from: -160 },
        { art: art.blue, x: 862, y: 503, h: 82, r: 0, car: 1, from: 700 },
        { art: art.yellow, x: 894, y: 565, h: 100, r: 0.52, car: 2, from: 1600 }
    ];
    cast.forEach((c, i) => {
        const w = (c.h * c.art.width) / c.art.height;
        let { x, y, r } = c;
        let size = 1;
        let squash = 0;
        if (t < 2.3) {
            // They jump from the ticket onto the train as it passes.
            const seat =
                trainFront(t) -
                TRAIN_LENGTH +
                (c.car * CAR + 200) * TRAIN_SCALE;
            const seatY =
                RAIL -
                292 * TRAIN_SCALE -
                Math.abs(Math.sin(t * 17 + i * 1.3)) * 26;
            const land = TRAIN_IN + 0.62 + (2 - i) * 0.12;
            const p = span(t, land - 0.55, land);
            const crouch = span(t, 0.22, land - 0.55);
            squash = p > 0 ? -0.18 * Math.sin(p * Math.PI) : 0.24 * crouch;
            x = mix(x, seat, easeInOut(p));
            y = mix(y, seatY, easeInOut(p)) - Math.sin(p * Math.PI) * 300;
            size = mix(1, 2.5, easeInOut(p));
            r = mix(r, Math.sin(t * 17 + i) * 0.1, p) + (p % 1) * Math.PI * 2;
        } else {
            const land = HOP + 0.35 + i * 0.2;
            const p = span(t, land - 0.5, land);
            if (p <= 0) return;
            x = mix(c.from, x, p);
            y = mix(300, y, p) - Math.sin(p * Math.PI) * 290;
            size = mix(2.1, 1, easeOut(p));
            r += (1 - p) * (i === 2 ? 5 : -5);
            squash = p < 1 ? -0.15 : 0.34 * ring(t - land, 22, 7);
            // A little hop when the iron hits.
            const jump = span(t, BRAND + 0.02 + i * 0.03, BRAND + 0.4);
            y -= Math.sin(jump * Math.PI) * 42;
        }
        at(
            ctx,
            { x, y, sx: size * (1 + squash * 0.6), sy: size * (1 - squash) },
            () => {
                ctx.translate(0, -c.h / 2);
                ctx.rotate(r);
                ctx.drawImage(c.art, -w / 2, -c.h / 2, w, c.h);
            }
        );
        if (i === 0) {
            // The hummingbird keeps up on its own.
            const away = t < 2.3 ? span(t, 0.6, 1) : 1 - span(t, 5.2, 5.9);
            const calm = span(t, 0, 0.3) * (1 - span(t, 7.5, 8));
            const lift = Math.sin(t * 9) * 5 * calm;
            at(
                ctx,
                {
                    x: 293 + easeIn(away) * (t < 2.3 ? 1400 : -600),
                    y: 463 + lift - Math.sin(away * Math.PI) * 190,
                    r: -0.3 * away
                },
                () => ctx.drawImage(art.hummingbird, -17, -16, 34, 32),
                away < 1 ? 1 : 0
            );
        }
    });
};

/* ------------------------------ Whole frame ----------------------------- */

const drawImpact = (ctx: Ctx, t: number) => {
    const dt = t - SLAM;
    if (dt < 0 || dt > 0.9) return;
    const p = dt / 0.9;
    for (let i = 0; i < 34; i++) {
        const side = i / 34;
        const a = side * Math.PI * 2;
        const go = easeOut(p) * (150 + 190 * rand(i));
        circle(
            ctx,
            i % 2 ? "#FBDDA6" : "#F2B873",
            720 + Math.cos(a) * (560 + go),
            612 + Math.sin(a) * (185 + go * 0.8),
            (36 + 54 * rand(i + 3)) * (1 - easeIn(p)) * Math.min(1, dt * 18)
        );
    }
};

const drawEmbers = (ctx: Ctx, t: number) => {
    const alpha = span(t, 3.4, 4.2) * (1 - span(t, 7, 7.8));
    if (alpha <= 0) return;
    for (let i = 0; i < 46; i++) {
        const speed = 90 + 150 * rand(i);
        const y = 1120 - ((rand(i + 50) * 1200 + t * speed) % 1200);
        const x =
            rand(i + 90) * TICKET_WIDTH + Math.sin(t * 2 + i) * 26 + t * 14;
        const r = 2 + 4 * rand(i + 7);
        ctx.globalAlpha = alpha * (0.35 + 0.65 * Math.abs(Math.sin(t * 5 + i)));
        circle(ctx, i % 3 ? "#FFE08A" : "#FFF6D8", x, y, r);
    }
    ctx.globalAlpha = 1;
};

const shake = (t: number) => {
    const hits: [number, number][] = [
        [SLAM, 26],
        [BRAND, 15],
        ...TAGLINE.map((s): [number, number] => [s, 8])
    ];
    let power =
        t < TRAIN_OUT
            ? 9 * easeIn(span(t, 0.12, 0.75)) * (1 - span(t, 1.5, TRAIN_OUT))
            : 0;
    for (const [s, size] of hits) {
        if (t >= s) power += size * Math.exp(-(t - s) * 9);
    }
    return power < 0.2
        ? { x: 0, y: 0 }
        : { x: Math.sin(t * 91) * power, y: Math.cos(t * 113) * power };
};

/**
 * Draws one moment of the loop. The context must be scaled so that the picture
 * is TICKET_WIDTH by TICKET_HEIGHT.
 */
export const drawTicketFrame = (
    ctx: Ctx,
    art: TicketArt,
    time: number,
    name: string
) => {
    const t = ((time % TICKET_DURATION) + TICKET_DURATION) % TICKET_DURATION;
    const { x, y } = shake(t);
    ctx.imageSmoothingQuality = "high";
    ctx.save();
    ctx.translate(x, y);
    drawSky(ctx);
    drawDesert(ctx, t);
    drawEmbers(ctx, t);
    drawImpact(ctx, t);
    drawTrainSmoke(ctx, t, false);

    // The train runs in front of everything it knocks over.
    if (t < TOSS) drawTicket(ctx, art, t, name);
    if (t < 2) drawWords(ctx, t);
    drawBigTrain(ctx, t);
    if (t >= TOSS) drawTicket(ctx, art, t, name);
    if (t >= 2) drawWords(ctx, t);
    drawCharacters(ctx, art, t);
    drawTrainSmoke(ctx, t, true);

    // Heat from the iron on the stub.
    const brandAge = t - BRAND;
    if (brandAge > -0.2 && brandAge < 1) {
        const heat = brandAge < 0 ? 1 + brandAge * 5 : 1 - brandAge;
        glow(ctx, TX + 1026, TY + 235, 430, "255, 150, 40", 0.8 * heat);
        sparks(ctx, TX + 1026, TY + 235, brandAge, {
            count: 64,
            speed: 1150,
            seed: 700,
            life: 0.95
        });
    }
    ctx.restore();

    // A flash on the slam.
    const flash = t >= SLAM ? 1 - span(t, SLAM, SLAM + 0.16) : 0;
    if (flash > 0) {
        ctx.fillStyle = `rgba(255, 246, 215, ${0.6 * flash})`;
        ctx.fillRect(0, 0, TICKET_WIDTH, TICKET_HEIGHT);
    }
};

/* -------------------------------- Loading ------------------------------- */

const loadImage = async (src: string) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
};

const scratch = (width: number, height: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
};

const tint = (image: HTMLImageElement, color: string) => {
    const canvas = scratch(748, 812);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
};

/** Loads the pictures and fonts that the frames need. */
export const loadTicketArt = async (labelFont: string): Promise<TicketArt> => {
    const load = (file: string) => loadImage(`/rsvp/ticket/${file}`);
    const [orange, hummingbird, blue, yellow, longhorn] = await Promise.all([
        load("orange.webp"),
        load("hummingbird.webp"),
        load("blue.webp"),
        load("yellow.webp"),
        load("longhorn.svg"),
        document.fonts.load(`40px ${DISPLAY}`),
        document.fonts.load(`600 40px ${labelFont}`)
    ]);
    return {
        orange,
        hummingbird,
        blue,
        yellow,
        brandHot: tint(longhorn, "#FFAE24"),
        brandWarm: tint(longhorn, "#E03A0C"),
        brandCool: tint(longhorn, "#C68A66"),
        labelFont,
        front: scratch(TW * 2, TH * 2),
        back: scratch(TW * 2, TH * 2)
    };
};
