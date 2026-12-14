import type { Idea, Pace, Role } from "./types";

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

export const ROLES: { value: Role; label: string }[] = [
    { value: "hacker", label: "Hacker" },
    { value: "sponsor", label: "Sponsor" },
    { value: "mentor", label: "Mentor" },
    { value: "judge", label: "Judge" },
    { value: "staff", label: "Staff" }
];

export const IDEAS: { value: Idea; label: string; hint: string }[] = [
    {
        value: "own",
        label: "Has my own idea",
        hint: "I'm coming with something I want to build."
    },
    {
        value: "any",
        label: "Willing to build anything",
        hint: "Happy to jump on whatever the team picks."
    }
];

/** "Not sure yet" is null. Teams are up to 4, including them. */
export const SEEKING_OPTIONS: { value: number | null; label: string }[] = [
    { value: null, label: "Not sure yet" },
    ...Array.from({ length: MAX_TEAMMATES }, (_, i) => ({
        value: i + 1,
        label: String(i + 1)
    }))
];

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
