// Generated from the landing page's source art; regenerate rather than edit.
// width/height are the files' pixel sizes; `small` is the width of the
// <name>-small.webp variant; `large` is the width of the <name>-2x.webp
// variant (art with baked-in text, for retina screens); `y` is a slice's top
// row in the original 1440px-wide background (14.4px = 1cqw).
export const sequenceAssets = {
    "bg-desert-1": { width: 1440, height: 1196, small: 720, y: 0 },
    "bg-desert-2": { width: 1440, height: 1196, small: 720, y: 1194 },
    // The middle desert's depth planes, cut out of bg-desert-2 along the
    // Figma layers; `x`/`y` place them in the original background.
    "desert-sun": { width: 88, height: 88, small: 44, x: 745, y: 1350 },
    "desert-clouds": {
        width: 1348,
        height: 485,
        small: 674,
        x: 0,
        y: 1194
    },
    "desert-rocks-far": {
        width: 1023,
        height: 502,
        small: 512,
        x: 312,
        y: 1303
    },
    "desert-floor": { width: 1440, height: 596, small: 720, x: 0, y: 1534 },
    "desert-rocks-near": { width: 451, height: 499, small: 226, x: 0, y: 1293 },
    "bg-saloon-1": { width: 1440, height: 2118, small: 720, y: 3335 },
    "bg-saloon-2": { width: 1440, height: 2118, small: 720, y: 5451 },
    "bg-saloon-3": { width: 1440, height: 2118, small: 720, y: 7567 },
    "bg-saloon-4-clean": { width: 1440, height: 2116, small: 720, y: 9683 },
    "saloon-facade": { width: 1969, height: 1561, small: 985 },
    "saloon-doors-closed": { width: 225, height: 293 },
    "saloon-doors-opening": { width: 225, height: 293 },
    "saloon-doors-open": { width: 225, height: 293 },
    "marquee-sign": { width: 1181, height: 1459, small: 591 },
    "marquee-sign-bulbs": { width: 1181, height: 1459 },
    "minecart-1": { width: 607, height: 574 },
    "howdy-note": { width: 658, height: 784, small: 329, large: 1316 },
    clouds: { width: 2189, height: 486, small: 1095 },
    "rocks-behind-building": { width: 1440, height: 1601, small: 720 },
    bartender: { width: 899, height: 985, small: 450 },
    "testimonial-1": { width: 1440, height: 1134, small: 720, large: 2780 },
    "testimonial-2": { width: 1440, height: 1017, small: 720, large: 2812 },
    "testimonial-3": { width: 1440, height: 1098, small: 720, large: 2634 },
    "minecart-back": { width: 746, height: 657 },
    "minecart-front": { width: 746, height: 657 },
    "character-orange": { width: 421, height: 354 },
    "character-yellow": { width: 385, height: 385 },
    "character-blue": { width: 314, height: 314 },
    tumbleweed: { width: 155, height: 131 },
    crow: { width: 54, height: 144 },
    "hanging-light": { width: 240, height: 504 },
    "saloon-edge-left": { width: 622, height: 1181 },
    "saloon-edge-right": { width: 622, height: 1181 },
    "saloon-shader": { width: 1440, height: 2268 }
} as const;

export type SequenceAssetName = keyof typeof sequenceAssets;
