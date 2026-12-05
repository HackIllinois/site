import type { Pace } from "./types";

export const INTERESTS = [
    "AI",
    "Game Dev",
    "Web3",
    "Education",
    "Biomedical Tech",
    "AR/VR",
    "Sustainability",
    "FinTech",
    "Fine Arts",
    "Cybersecurity",
    "Robotics",
    "Audio Tech"
];

export const MAX_INTERESTS = 5;
export const MAX_TEAMMATES = 3; // Teams of up to 4 hackers, including you

export const LIMITS = {
    name: 60,
    caption: 80,
    promptAnswer: 200,
    skill: 50,
    why: 100,
    lookingFor: 100,
    handle: 120
};

export const PROMPTS = [
    "My hacking style is 10% planning and 90%...",
    "My ultimate hacker flex is...",
    "My ideal 3:00 AM hackathon state of mind is...",
    "In a team setting, you can usually rely on me to..."
];

export const PRONOUNS = ["they/them", "she/her", "he/him"];

export const PACES: { value: Pace; label: string; hint: string }[] = [
    {
        value: "any",
        label: "Up for anything",
        hint: "No preference. Happy to match whatever the team is doing."
    },
    {
        value: "mild",
        label: "Mild",
        hint: "Chill pace. Taking it easy, exploring the event, and keeping things low stress."
    },
    {
        value: "medium",
        label: "Medium",
        hint: "Building something real, with sleep and a few workshops along the way."
    },
    {
        value: "maxxed",
        label: "Maxxed",
        hint: "In it to win it. Locked in from opening ceremony to the final push."
    }
];

export const TEAM_SIZE_OPTIONS = [
    { value: 0, label: "No, it's just me for now" },
    { value: 1, label: "Yes, 1 other person" },
    { value: 2, label: "Yes, 2 other people" },
    { value: 3, label: "Yes, 3 other people (we're full)" }
];

/** How many more they can look for, given their team so far. Teams are up to 4 including them. */
export function seekingOptions(teamSize: number) {
    const room = MAX_TEAMMATES - teamSize;
    return Array.from({ length: room + 1 }, (_, n) => ({
        value: n,
        label: n === 0 ? "0, I'm not looking right now" : String(n)
    }));
}

/** What Adonix accepts for an uploaded headshot. */
export const HEADSHOT_TYPES = [
    "image/png",
    "image/jpeg",
    "image/webp"
] as const;
export const HEADSHOT_MAX_BYTES = 5 * 1024 * 1024;

/** Preset avatars in public/avatars, for hackers who'd rather not upload a photo. */
export const AVATARS = Array.from(
    { length: 24 },
    (_, i) => `/avatars/${String(i + 1).padStart(2, "0")}.svg`
);
