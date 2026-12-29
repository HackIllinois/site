import {
    dietaryRestrictionsOptions,
    NO_DIETARY_RESTRICTIONS,
    OTHER_DIETARY_RESTRICTION
} from "./options";
import type { ProfileFormInfo } from "./types";

type DietaryFields = Pick<
    ProfileFormInfo,
    "dietaryRestrictions" | "otherDietaryRestrictions"
>;

/** Keeps "None" from being selected together with a restriction. */
export function selectDietary(previous: string[], next: string[]): string[] {
    if (!next.includes(NO_DIETARY_RESTRICTIONS)) return next;
    return previous.includes(NO_DIETARY_RESTRICTIONS)
        ? next.filter(option => option !== NO_DIETARY_RESTRICTIONS)
        : [NO_DIETARY_RESTRICTIONS];
}

/** The list Adonix stores: the selected options, then the typed text. */
export function dietaryToList(values: DietaryFields): string[] {
    // The text box is hidden, but keeps its text, while "Other" is not selected.
    const other = values.dietaryRestrictions.includes(OTHER_DIETARY_RESTRICTION)
        ? values.otherDietaryRestrictions.trim()
        : "";
    return [...values.dietaryRestrictions, ...(other ? [other] : [])];
}

/** The reverse of dietaryToList. Keeps every restriction it does not know. */
export function dietaryFromList(list: string[]): DietaryFields {
    const selected = list.filter(r => dietaryRestrictionsOptions.includes(r));
    const typed = list.filter(r => !dietaryRestrictionsOptions.includes(r));
    if (typed.length > 0 && !selected.includes(OTHER_DIETARY_RESTRICTION)) {
        selected.push(OTHER_DIETARY_RESTRICTION);
    }
    return {
        dietaryRestrictions: selected,
        otherDietaryRestrictions: typed.join(", ")
    };
}
