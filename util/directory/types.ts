export type Pace = "any" | "mild" | "medium" | "maxxed";

export type Role = "hacker" | "sponsor" | "mentor" | "judge" | "staff";

/** Coming with an idea of their own, or happy to build whatever the team picks. */
export type Idea = "own" | "any";

export type ProfileStatus = "none" | "draft" | "published";

/** How the signed-in hacker relates to someone in the directory. */
export type Relation = "none" | "pending" | "incoming" | "teammate" | "self";

export type Contact = {
    email: string;
    slack: string;
    linkedin: string;
    discord: string;
    x: string;
};

/**
 * Everything a hacker writes about themselves, as Adonix returns it. Shared by the RSVP and edit forms.
 * `headshot` is a signed S3 url for an uploaded photo (valid for about an hour), a preset
 * `/avatars/*.svg` path, or null.
 */
export type Profile = {
    name: string;
    pronouns: string[];
    headshot: string | null;
    caption: string;
    prompt: string;
    promptAnswer: string;
    skills: string[];
    interests: string[];
    why: string;
    roles: Role[];
    idea: Idea | null;
    lookingForTeam: boolean;
    /** How many teammates they want, if they said. Always null when not looking. */
    seeking: number | null;
    pace: Pace;
    lookingFor: string;
    contact: Contact;
};

/** School and study level, read from the hacker's registration. Null if they never registered. */
export type Schooling = {
    school: string | null;
    education: string | null;
};

export type Hacker = Profile &
    Schooling & {
        id: string;
        /** Display names of confirmed teammates outside the viewer's view of the directory. */
        otherTeammates: string[];
        relation: Relation;
    };

export type Me = Schooling & {
    id: string;
    status: ProfileStatus;
    profile: Profile;
    /** Registered hackers' name, email and school come from registration and can't be edited. */
    registered: boolean;
    added: string[];
    addedMe: string[];
};

export type DirectoryData = {
    open: boolean;
    hackers: Hacker[];
    me: Me;
};

/** The body of PATCH /directory/me/. Adonix rejects unknown keys, so there is no `headshot` here. */
export type ProfileUpdate = Omit<Profile, "headshot" | "contact"> & {
    /** A preset avatar path, like /avatars/3.svg. Ignored by Adonix while an uploaded photo exists. */
    avatar: string | null;
    contact: Partial<Contact>;
};

export type MeUpdate = {
    profile?: Partial<ProfileUpdate>;
    status?: Exclude<ProfileStatus, "none">;
};

/** A presigned S3 POST: send every field, then the file last. */
export type HeadshotUpload = {
    url: string;
    fields: Record<string, string>;
};

/** Every Adonix error body. `missing` comes with 422 IncompleteProfile. */
export type ApiErrorBody = {
    error: string;
    message: string;
    missing?: string[];
};
