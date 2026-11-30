// Fixes the shading baked into the saloon facade (saloon-facade.webp).
//
// In Figma (HackIllinois 2027 Website, Landing > Desktop - 2 > BUILDING DECO >
// DARK LIGHTING) three blurred #3D2B54 shapes shade the building with the
// overlay blend mode: Vector 197 (node 2922:357) on the lower right wall, and
// Vectors 200 and 201 (2928:361, 2928:362) along the left and right porch.
// The facade was exported with them baked in, which went wrong twice:
//   - Beside the right wall, Vector 197's blur spilled onto transparent
//     pixels, where overlay has nothing to blend with, so it came out as a
//     raw purple fringe peeking out past the building.
//   - The export was clipped to the 1440px frame, so the porch shading stops
//     in a hard vertical line at the frame edges, x 255 and 1700 here.
//
// This script removes the fringe and continues the porch shading past both
// cuts, on the wood and on the ground below it. Past a cut it reuses the
// shading measured just inside it, row by row, shifted along the porch's
// diagonal, so it joins the baked shading without a seam, and fades it out
// where the Figma shape ends.
//
// Run once on the facade as exported from Figma:
//   node scripts/saloon_shading.mjs <exported-facade.webp>
// It overwrites saloon-facade.webp and saloon-facade-small.webp in
// public/landing/frontier/sequence/.

import sharp from "sharp";
import path from "node:path";

const OUT = "public/landing/frontier/sequence";
const W = 1969;
const H = 1561;
const SHADE = [0x3d, 0x2b, 0x54].map(v => v / 255);

// The frame edges (Figma x 0 and 1440) in facade px, and Figma px per
// facade px.
const CUT_LEFT = 255;
const CUT_RIGHT = 1700;
const SCALE = (CUT_RIGHT - CUT_LEFT) / 1440;
const BLUR = 25 * SCALE;

// Each porch shape runs diagonally up and out from the cut, by its edges'
// slope in Figma: Vector 200 from (-190, 3174) to (163.5, 3354), Vector 201
// from (1280, 3353) to (1615.5, 3182). `end` is where the shape stops.
const SIDES = [
    { cut: CUT_LEFT, dir: -1, slope: 180 / 353.5, end: CUT_LEFT - 190 * SCALE },
    {
        cut: CUT_RIGHT,
        dir: 1,
        slope: 171 / 335.5,
        end: CUT_LEFT + 1615.5 * SCALE
    }
];
// Rows of the porch and the ground just below it.
const TOP = 1150;
// Vector 197's fringe lies right of x 1550 (the right wall ends near 1685).
const FRINGE_LEFT = 1550;
// Columns sampled on each side of a cut.
const SAMPLE = 5;

const input = process.argv[2];
if (!input) {
    console.error(
        "usage: node scripts/saloon_shading.mjs <exported-facade.webp>"
    );
    process.exit(1);
}

const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
if (info.width !== W || info.height !== H)
    throw new Error(`expected ${W}x${H}`);

const at = (x, y) => (y * W + x) * 4;
const opaque = (x, y) => data[at(x, y) + 3] === 255;
const isShade = p =>
    data[p + 3] > 0 && data[p + 3] < 250 && data[p + 2] > data[p] + 5;
const overlay = (b, s) => (b <= 0.5 ? 2 * b * s : 1 - 2 * (1 - b) * (1 - s));

// Smooths a per-row profile, ignoring rows with no samples.
function smooth(values, weights, radius) {
    const out = new Float32Array(H);
    for (let y = 0; y < H; y++) {
        let sum = 0;
        let total = 0;
        for (let d = -radius; d <= radius; d++) {
            const r = y + d;
            if (r < 0 || r >= H || !weights[r]) continue;
            const w = Math.exp(-(d * d) / (2 * (radius / 2) ** 2)) * weights[r];
            sum += values[r] * w;
            total += w;
        }
        out[y] = total > 0 ? sum / total : 0;
    }
    return out;
}

// Per row at a cut: how strongly the wood inside is shaded (the overlay mix
// that turns the unshaded wood just outside into it), and the alpha of the
// shading over the transparent ground just inside.
function measure({ cut, dir }) {
    const inside = x => cut - dir * (1 + x);
    const outside = x => cut + dir * (1 + x);
    const wood = new Float32Array(H);
    const woodWeight = new Float32Array(H);
    const ground = new Float32Array(H);
    const groundWeight = new Float32Array(H);
    for (let y = TOP; y < H; y++) {
        let num = 0;
        let den = 0;
        for (let i = 0; i < SAMPLE; i++) {
            const xi = inside(i);
            const xo = outside(i);
            if (opaque(xi, y) && opaque(xo, y)) {
                for (let c = 0; c < 3; c++) {
                    const b = data[at(xo, y) + c] / 255;
                    const o = data[at(xi, y) + c] / 255;
                    const d = overlay(b, SHADE[c]) - b;
                    num += (o - b) * d;
                    den += d * d;
                }
            }
            const p = at(xi, y);
            if (isShade(p)) {
                ground[y] += data[p + 3];
                groundWeight[y] += 1;
            } else if (data[p + 3] === 0) {
                groundWeight[y] += 1;
            }
        }
        if (den > 0.004) {
            wood[y] = num / den;
            woodWeight[y] = den;
        }
        if (groundWeight[y]) ground[y] /= groundWeight[y];
    }
    const woodProfile = smooth(wood, woodWeight, 8);
    for (let y = 0; y < H; y++)
        woodProfile[y] = Math.min(0.6, Math.max(0, woodProfile[y]));
    return { wood: woodProfile, ground: smooth(ground, groundWeight, 4) };
}

// The Gaussian falloff of the blurred shape's far end.
const falloff = (x, { dir, end }) => {
    const t = (dir * (end - x)) / BLUR;
    return 0.5 * (1 + erf(t / Math.SQRT2));
};
function erf(x) {
    const s = Math.sign(x);
    const a = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * a);
    const y =
        1 -
        ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t -
            0.284496736) *
            t +
            0.254829592) *
            t *
            Math.exp(-a * a);
    return s * y;
}

const profiles = SIDES.map(measure);

// 1. The fringe beside the right wall: shading over nothing, above the porch.
// The wall's anti-aliased edge pixels are part fringe too; wood stays far
// redder than blue (b - r <= -25), so anything bluer goes.
for (let y = 0; y < TOP + 100; y++) {
    for (let x = FRINGE_LEFT; x < W; x++) {
        const p = at(x, y);
        if (
            data[p + 3] > 0 &&
            data[p + 3] < 250 &&
            data[p + 2] - data[p] > -20
        ) {
            data[p + 3] = 0;
        }
    }
}

// 2. The porch shading past each cut.
SIDES.forEach((side, s) => {
    const { wood, ground } = profiles[s];
    for (let y = TOP; y < H; y++) {
        for (let x = side.cut + side.dir; x >= 0 && x < W; x += side.dir) {
            const distance = Math.abs(x - side.cut);
            const source = Math.round(y + side.slope * distance);
            if (source >= H) continue;
            const fade = falloff(x, side);
            if (fade < 0.002) break;
            const p = at(x, y);
            const alpha = data[p + 3];
            if (alpha === 0) {
                const shade = ground[source] * fade;
                if (shade < 0.5) continue;
                data[p] = Math.round(SHADE[0] * 255);
                data[p + 1] = Math.round(SHADE[1] * 255);
                data[p + 2] = Math.round(SHADE[2] * 255);
                data[p + 3] = Math.round(shade);
                continue;
            }
            const a = wood[source] * fade;
            if (a <= 0) continue;
            for (let c = 0; c < 3; c++) {
                const b = data[p + c] / 255;
                data[p + c] = Math.round(
                    (b + (overlay(b, SHADE[c]) - b) * a) * 255
                );
            }
        }
    }
});

const facade = sharp(data, { raw: { width: W, height: H, channels: 4 } });
const webp = { quality: 90, alphaQuality: 100, effort: 6 };
await facade.clone().webp(webp).toFile(path.join(OUT, "saloon-facade.webp"));
await facade
    .clone()
    .resize(985)
    .webp(webp)
    .toFile(path.join(OUT, "saloon-facade-small.webp"));
