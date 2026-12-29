import majors from "@/modules/majors.json";
import schools from "@/modules/schools.json";
import states from "@/modules/states.json";
import countries from "@/modules/countries.json";

export const OTHER_PLEASE_SPECIFY = "Other (please specify)";
export const OTHER_VC_PLEASE_SPECIFY =
    "Another option not listed (please specify)";
export const OTHER_MAJOR_OPTION = "Other (please specify)";
export const US_COUNTRY_OPTION = "United States";
export const FIRST_HACKATHON_OPTION = "0";

export const ageOptions: string[] = [];
for (let i = 18; i < 25; i += 1) {
    ageOptions.push(String(i));
}
ageOptions.push("25+");

export const genderOptions: string[] = [
    "Man",
    "Woman",
    "Non-Binary",
    "Prefer to Self-Describe",
    "Prefer Not to Answer"
];

export const RACE_NOT_DISCLOSED = "I choose not to disclose";

export const raceOptions: string[] = [
    "American Indian or Alaskan Native",
    "Asian",
    "Black or African American",
    "Hispanic or Latinx",
    RACE_NOT_DISCLOSED,
    "Middle Eastern or North African",
    "Native Hawaiian or Other Pacific Islander",
    "White"
];

export const numHackathonOptions: string[] = ["0", "1", "2-3", "4+"];

export const countryOptions: string[] = countries;

export const stateOptions: string[] = [...states, "Other"];

export const schoolOptions: string[] = schools;

export const studyLevelOptions: string[] = [
    "Undergraduate University (3+ year)",
    "Graduate University (Masters, Professional, Doctoral, etc)",
    "Undergraduate University (2 year - community college or similar)",
    "Secondary / High School",
    "Code School / Bootcamp",
    "Other Vocational / Trade Program or Apprenticeship",
    "Post Doctorate",
    "Other",
    "I'm not currently a student"
];

const graduationSeasons = ["Fall", "Spring"] as const;
const graduationYears: string[] = [];
for (let year = 2031; year >= 2027; year -= 1) {
    for (const season of graduationSeasons) {
        graduationYears.push(`${season} ${year}`);
    }
}
graduationYears.push("N/A");
export const graduationYearOptions: string[] = graduationYears;

export const majorOptions: string[] = majors;

export const underrepresentedOptions: string[] = ["Yes", "No", "Unsure"];

export const attributionOptions: string[] = [
    "HackIllinois Newsletter",
    "Instagram",
    "Facebook",
    "Flyers",
    "Discord",
    "Promotional Email",
    "LinkedIn",
    "Word of Mouth",
    OTHER_PLEASE_SPECIFY
];

export const eventInterestOptions: string[] = [
    "Attending Technical Workshops",
    "Winning Prizes",
    "Mini Events & Game Tournaments",
    "Working with Mentors",
    "Company Q&A’s & Networking",
    "Meeting New People",
    OTHER_PLEASE_SPECIFY
];

export const vcInvolvementOptions: string[] = [
    "Meeting/Connecting with VCs",
    "Exploring a scout role",
    "Considering VC part-time or full-time in the future",
    "Currently pursuing VC part-time or full-time",
    "Connecting with other founders",
    "Just curious and want to learn how VC works",
    OTHER_VC_PLEASE_SPECIFY
];

export const travelReimbursementOptions: string[] = ["Yes", "No"];

export const shirtSizeOptions: string[] = ["XS", "S", "M", "L", "XL", "2XL"];

/** Adonix does not count "None" as a restriction when it sets the food wave. */
export const NO_DIETARY_RESTRICTIONS = "None";
export const OTHER_DIETARY_RESTRICTION = "Other";

export const dietaryRestrictionsOptions: string[] = [
    NO_DIETARY_RESTRICTIONS,
    "Vegetarian",
    "Vegan",
    "Pescetarian",
    "Gluten-Free",
    "Kosher",
    "Halal",
    "Dairy-Free",
    "No Beef",
    "Peanuts",
    "Treenuts",
    "Eggs",
    "Soy",
    "Shellfish",
    "Fish",
    "Sesame",
    OTHER_DIETARY_RESTRICTION
];

/** The project interests a hacker can pick for their directory card. */
export const directoryInterestOptions: string[] = [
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
