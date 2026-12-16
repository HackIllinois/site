import type { LegalTabId } from "@/app/legal/content";
import type { NavButtonThemeId } from "@/components/Form/NavigationButton/navButtonThemes";
import type {
    RegistrationBackgroundArt,
    RegistrationBackgroundId
} from "@/modules/RegistrationBackgrounds";
import { registrationBackgrounds } from "@/modules/RegistrationBackgrounds";

export type Step = RegistrationBackgroundArt & {
    /** Scene key: also the name of the source art in public/registration/backgrounds/. */
    id: RegistrationBackgroundId;
    name: string;
    /** Short label for nav plaques (fits 260×66 arrow). */
    navLabel: string;
    color: string;
    shadeColor: string;
    titleShadowColor: string;
    /** Textured plaque theme matching the stage sunset background. */
    buttonTheme: NavButtonThemeId;
};

export const steps: Step[] = [
    {
        ...registrationBackgrounds.personal_info,
        id: "personal_info",
        name: "Personal Details",
        navLabel: "PERSONAL",
        color: "#3A2541",
        shadeColor: "#8A310F",
        titleShadowColor: "rgba(97, 19, 13, 0.8)",
        buttonTheme: "sunset1"
    },
    {
        ...registrationBackgrounds.canyon_background_info,
        id: "canyon_background_info",
        name: "Background Information",
        navLabel: "BACKGROUND",
        color: "#7A1F6E",
        shadeColor: "#6F124D",
        titleShadowColor: "rgba(81, 11, 62, 0.8)",
        buttonTheme: "sunset2"
    },
    {
        ...registrationBackgrounds.app_questions,
        id: "app_questions",
        name: "Application Questions",
        navLabel: "APPLICATION",
        color: "#01313B",
        shadeColor: "#49145F",
        titleShadowColor: "rgba(58, 11, 81, 0.8)",
        buttonTheme: "sunset6"
    },
    {
        ...registrationBackgrounds.attending_hack,
        id: "attending_hack",
        name: "Attending HackIllinois",
        navLabel: "ATTENDING",
        color: "#87304E",
        shadeColor: "#25144F",
        titleShadowColor: "rgba(28, 10, 73, 0.8)",
        buttonTheme: "sunset7"
    },
    {
        ...registrationBackgrounds.review,
        id: "review",
        name: "Review & Submit",
        navLabel: "REVIEW",
        color: "#983300",
        shadeColor: "#125479",
        titleShadowColor: "#1C3132",
        buttonTheme: "ocean"
    },
    {
        ...registrationBackgrounds.confirmation,
        id: "confirmation",
        name: "Confirmation",
        navLabel: "CONFIRMATION",
        color: "#480021",
        shadeColor: "#8A310F",
        titleShadowColor: "#1C3132",
        buttonTheme: "sunset7"
    }
];

export const page_slugs = [
    "personal-information",
    "background-information",
    "application-questions",
    "attending-hackillinois",
    "review-and-submit",
    "confirmation"
] as const;

export const OTHER_SCHOOL_OPTION = "Other - Not Listed";

export const MLH_PRIVACY_POLICY_URL =
    "https://github.com/MLH/mlh-policies/blob/main/privacy-policy.md";

export const MLH_CONTEST_TERMS_URL =
    "https://github.com/MLH/mlh-policies/blob/main/contest-terms.md";

export const MLH_CODE_OF_CONDUCT_URL =
    "https://github.com/MLH/mlh-policies/blob/main/code-of-conduct.md";

export const PRO_LEVEL_NAME = "HackOutlaws Pro Level";

/** Page describing HackOutlaws Pro Level. */
export const PRO_LEVEL_URL = "/challenge";

export const HARDWARE_INTEREST_FORM_URL =
    "https://docs.google.com/forms/d/e/1FAIpQLSdIa_gWdOqxJYPPtwq1R4JE-73zV955AR1f090xjdY6o7i-4Q/viewform";

export const REGISTRATION_YEAR = 2027;
const DEADLINE_TIME = "11:59 p.m. CT";

/** Apply (and finish the Pro Level challenge) by this date for priority consideration. */
export const PRIORITY_DEADLINE_DATE = `January 15, ${REGISTRATION_YEAR}`;

/** Registration closes on this date. */
export const GENERAL_DEADLINE_DATE = `January 29, ${REGISTRATION_YEAR}`;

export const PRIORITY_DEADLINE = `${PRIORITY_DEADLINE_DATE} at ${DEADLINE_TIME}`;
export const GENERAL_DEADLINE = `${GENERAL_DEADLINE_DATE} at ${DEADLINE_TIME}`;

/** Both deadlines in one sentence, as shown during registration. */
export const DEADLINES_SENTENCE = `The priority deadline is ${PRIORITY_DEADLINE_DATE}, and the general deadline is ${GENERAL_DEADLINE_DATE}, both at ${DEADLINE_TIME}.`;

export const RESPONSE_LIMITS = {
    firstHackathonReason: 1500,
    application1: 1500,
    application2: 1500,
    application3: 500,
    applicationOptional: 2000,
    eventSuggestions: 1500
} as const;

/** The four tabs of /legal, in the order the 2027 legal checkbox names them. */
export const LEGAL_DOCUMENTS: readonly { name: string; tab: LegalTabId }[] = [
    { name: "Privacy Policy", tab: "privacy-policy" },
    { name: "Terms & Conditions", tab: "terms-and-conditions" },
    { name: "Code of Conduct", tab: "code-of-conduct" },
    { name: "Complaint Procedures", tab: "complaint-procedures" }
];

export const AGE_ELIGIBILITY_NOTE =
    "You must be at least 18 years old on or before February 26th 2027 to attend HackIllinois 2027";

export const BEGINNER_PRIZE_NOTE =
    "A response to this question is required to be eligible for the beginner-level prize.";
