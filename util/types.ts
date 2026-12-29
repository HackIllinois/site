export type WithId<Type> = Type & { id: string };

export type MethodType = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type FileType = "resume" | "photo" | "blobstore";

export type AttendeeProfile = {
    userId: string;
    displayName: string;
    discordTag: string;
    avatarUrl: string;
    points: number;
    pointsAccumulated: number;
    foodWave: number;
    dietaryRestrictions: string[];
    shirtSize: string;
};

export type DecisionStatus = "TBD" | "ACCEPTED" | "REJECTED" | "WAITLISTED";
export type DecisionResponse = "PENDING" | "ACCEPTED" | "DECLINED";

export type RSVPInfo = {
    userId: string;
    status: DecisionStatus;
    admittedPro: boolean;
    response: DecisionResponse;
    emailSent: boolean;
    reimbursementValue: number;
    correctProChallenge: boolean;
    /** This hacker's own deadline (ISO time). Null when there is none. */
    rsvpDeadline?: string | null;
};

export type AcceptAdmissionRSVPRequest = {
    displayName: string;
    discordTag: string;
    avatarId: string;
    dietaryRestrictions: string[];
    shirtSize: string;
    githubUsername?: string;
};

/** The answers of the RSVP flow, before they are sent to Adonix. */
export type RsvpFormValues = ProfileFormInfo & {
    githubUsername: string;
    /** File name of a resume uploaded in this RSVP. Empty keeps the old one. */
    resumeFileName: string;
    joinDirectory: boolean | null;
    directorySkill: string;
    directoryInterests: string[];
    lookingForTeam: boolean | null;
};

/** A travel booking, stored as a receipt in Adonix (/reimbursement/receipts/). */
export type TravelBooking = {
    id: string;
    expenseDate: string;
    requestedAmountCents: number;
    originalFileName?: string;
    /** Null until the file reached storage. */
    uploadCompletedAt: string | null;
    status: "pending" | "approved" | "rejected";
};

export type TravelBookingRequest = {
    expenseDate: string;
    requestedAmountCents: number;
    contentType: string;
    fileName: string;
};

/** The part of a hacker directory profile that the RSVP fills in. */
export type DirectorySignup = {
    roles: ["hacker"];
    skills: string[];
    interests: string[];
    lookingForTeam: boolean;
};

export type UserAvatar = {
    avatarId: string;
};

export type RegistrationApplicationSubmitted = {
    userId: string;

    firstName: string;
    lastName: string;
    preferredName?: string;
    age: string;
    email: string;
    phoneNumber?: string;

    gender: string;
    race: string[];
    country: string;
    state?: string;

    school: string;
    education: string;
    graduate: string;
    major: string;
    underrepresented: string;
    hackathonsParticipated: string;

    interestSoftware: string;
    interestHardware: string;

    application1: string;
    application2: string;
    application3: string;
    applicationOptional?: string;

    pro?: boolean;

    attribution: string[];
    eventInterest: string[];
    vcInvolvement: string[];
    hardwareInterest: string;

    requestTravelReimbursement: boolean;
};

export type RegistrationApplicationDraftBody = {
    firstName?: string;
    lastName?: string;
    preferredName?: string;
    age?: string;
    email?: string;
    phoneNumber?: string;
    gender?: string;
    race?: string[];
    country?: string;
    state?: string;
    school?: string;
    education?: string;
    graduate?: string;
    major?: string;
    underrepresented?: string;
    hackathonsParticipated?: string;
    interestSoftware?: string;
    interestHardware?: string;
    application1?: string;
    application2?: string;
    application3?: string;
    applicationOptional?: string;
    pro?: boolean;
    attribution?: string[];
    eventInterest?: string[];
    vcInvolvement?: string[];
    hardwareInterest?: string;
    requestTravelReimbursement?: boolean;
    mlhNewsletter?: boolean;
    // New for 2027. Adonix does not store these yet (its schema strips
    // unknown keys), so they need backend fields before going live.
    firstHackathonReason?: string;
    portfolioLink?: string;
    eventSuggestions?: string;
};

/** Includes fields available only on the frontend. */
export type RegistrationApplicationDraftBodyForm = Omit<
    RegistrationApplicationDraftBody,
    "email"
> & {
    travelAcknowledge?: boolean;
    requestTravelReimbursement?: boolean;
    reviewedAcknowledge?: boolean;
    codeOfConductAcknowledge?: boolean;
    mlhDataSharingAcknowledge?: boolean;
    otherSchool?: string;
    otherMajor?: string;
    otherAttribution?: string;
    otherEventInterest?: string;
    otherVcInvolvement?: string;
    proChallengeAcknowledge?: boolean;
    hasResume?: boolean;
    /** Display only (review page); not sent to the API. */
    resumeFileName?: string;
    legalAcknowledge?: boolean;
    // Only used by the old, now-unused HackExperience/Transportation pages.
    hasAllergies?: boolean;
    allergyTypes?: string[];
    otherAllergyText?: string;
    transportationMethod?: string;
};

export type RegistrationResponseFieldInfo = {
    key: keyof RegistrationApplicationDraftBody;
    text: string;
    options?: string[] | { value: string; label: string }[];
    proOnly?: boolean;
    customEmptyMessage?: string;
    shownResponse?: string;
};

/**
 * (!!!) RegistrationData is deprecated. Use RegistrationApplicationDraftBody instead.
 */
export type RegistrationData = {
    legalName: string;
    preferredName: string;
    gender: string;
    race: string[];
    emailAddress: string;
    location: string;
    degree: string;
    university: string;
    gradYear: string;
    major: string;
    minor: string;
    hackEssay1: string;
    hackEssay2: string;
    optionalEssay: string;
    proEssay: string;
    considerForGeneral: string[];
    hackOutreach: string[];
    hackInterest: string[];
    dietaryRestrictions: string[];
    requestedTravelReimbursement: string[];
    travelAcknowledge: string[];
    reviewedInformationAcknowledge: string[];
};

export type ProfileFormInfo = {
    displayName: string;
    discordTag: string;
    shirtSize: string;
    dietaryRestrictions: string[];
    otherDietaryRestrictions: string;
    avatarId: string;
};

// Saloon Rush (Pro challenge). Mirrors RegistrationChallengeStatus in Adonix.
export type ChallengeRouteError = {
    driver: string;
    index: number;
    message: string;
};

export type ChallengeGradeReport = {
    instance: string;
    score: number;
    totalOrders: number;
    completed: number;
    onTime: number;
    lateMinutes: number;
    travelMinutes: number;
    errors: ChallengeRouteError[];
    powerupErrors: { index: number; message: string }[];
};

export type ChallengeTier = 1 | 2 | 3;

export type ChallengeTierProgress = {
    instanceId: string;
    attempts: number;
    bestScore: number;
    normalizedScore: number | null;
    lastReport: ChallengeGradeReport | null;
};

export type ChallengeTierStatus = ChallengeTierProgress & {
    tier: ChallengeTier;
    passPoints?: number | null;
    passed: boolean;
    unlocked: boolean;
};

export type ChallengeStatus = ChallengeTierProgress & {
    complete: boolean;
    passRatio: number;
    overallScore: number | null;
    tiers: ChallengeTierStatus[];
};

export type ChallengeErrorBody = {
    error: string;
    message: string;
    // Only on InvalidPlan: what's wrong with the file
    reason?: string;
};

export type ChallengeResponse =
    | { status: 200; body: ChallengeStatus }
    | { status: number; body: ChallengeErrorBody };

export type RefreshTokenResType = {
    token: string;
};

export type FormProps = {
    formIndex: number;
    setFormIndex: React.Dispatch<React.SetStateAction<number>>;
};

export enum Avatars {
    ARTEMIS = "artemis",
    ZEUS = "zeus",
    APHRODITE = "aphrodite",
    POSEIDON = "poseidon",
    APOLLO = "apollo",
    ATHENA = "athena",
    MEDUSA = "medusa",
    HADES = "hades"
}

export interface EventType {
    id: string;
    name: string;
    description: string;
    isAsync?: boolean;
    isPrivate?: boolean;
    startTime: number;
    endTime: number;
    locations: {
        description: string;
        tags: string[];
        latitude: number;
        longitude: number;
    }[];
    sponsor?: string;
    eventType: string;
    points: number;
    isPro: boolean;
}

export type MentorProfile = {
    name: string;
    description: string;
    imageUrl: string;
};

export type JudgeProfile = {
    name: string;
    description: string;
    imageUrl: string;
};

export type UserInfo = {
    userId: string;
    name: string;
    email: string;
};

export type DevUsersResponse = {
    users: UserInfo[];
};

export type DevLoginRequest = {
    userId?: string;
};

export type DevLoginResponse = {
    user: UserInfo;
    jwt: string;
};

export interface JobPosting {
    _id: string;
    companyName: string;
    logoUrl: string;
    jobTitle: string;
    jobDescription: string;
    applicationUrl: string;
    location?: string;
}
