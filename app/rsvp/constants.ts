import {
    PRO_LEVEL_NAME,
    steps as registrationSteps,
    type Step
} from "@/app/register/general/constants/registration";

/**
 * The deadline in event time, for example "January 25, 2027 at 11:59 PM CST".
 * Adonix decides it: priority applicants have an earlier one, and hackers
 * admitted after the last deadline have none (null).
 */
export const formatDeadline = (deadline?: string | null) =>
    deadline
        ? new Intl.DateTimeFormat("en-US", {
              timeZone: "America/Chicago",
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
              timeZoneName: "short"
          }).format(new Date(deadline))
        : null;

/** PLACEHOLDER: replace the image with the final LinkedIn post template. */
export const SHARE_IMAGE = "/rsvp/linkedin-post-placeholder.png";

export const trackName = (pro: boolean) =>
    // PRO_LEVEL_NAME is the plural name of the track.
    pro ? PRO_LEVEL_NAME.replace(/s$/, "") : "General Attendee";

/** PLACEHOLDER: replace the wording together with SHARE_IMAGE. */
export const shareCaption = (pro: boolean) =>
    `I'm excited to share that I've been accepted to HackIllinois 2027${
        pro ? ` as a ${trackName(true)}` : ""
    }! I'll be building at the University of Illinois Urbana-Champaign from February 26-28, 2027. See you there!

#HackIllinois #HackIllinois2027 #Hackathon`;

export type RsvpStepId = "decision" | "details" | "travel" | "share";
export type RsvpStep = Omit<Step, "id"> & { id: RsvpStepId };

// The RSVP borrows the registration scenes until it has its own design.
const scene = (name: string) => {
    const { id: _id, ...step } = registrationSteps.find(s => s.id === name)!;
    return step;
};

const allSteps: RsvpStep[] = [
    {
        ...scene("personal_info"),
        id: "decision",
        name: "Your Decision",
        navLabel: "DECISION"
    },
    {
        ...scene("canyon_background_info"),
        id: "details",
        name: "Your Details",
        navLabel: "DETAILS"
    },
    {
        ...scene("attending_hack"),
        id: "travel",
        name: "Travel",
        navLabel: "TRAVEL"
    },
    {
        ...scene("review"),
        id: "share",
        name: "Share",
        navLabel: "SHARE"
    }
];

/** The travel step is only for hackers who were offered a reimbursement. */
export const rsvpSteps = (reimbursed: boolean) =>
    allSteps.filter(step => reimbursed || step.id !== "travel");

/**
 * Whether this is the host school. Applicants normally pick it from the school
 * list, but can also type a school by hand.
 */
export const isUiucSchool = (school: string) =>
    /^\s*uiuc\s*$|urbana\s*[-–]?\s*champaign/i.test(school);

/** Dollars offered for travel, or null when there are none to offer. */
export const offeredReimbursement = (value: number, school = "") =>
    value > 0 && !isUiucSchool(school) ? value : null;
