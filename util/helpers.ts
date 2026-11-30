import { APIError } from "./error";

export function handleError(body: {
    message: string;
    status: number;
    type: string;
}) {
    if (body && body.message) {
        alert(body.message);
    } else {
        alert(body);
    }
    throw new APIError(body);
}

const MAX_INTERNATIONAL_PHONE_DIGITS = 15;

/**
 * Formats phone input as it is typed and drops anything that is not part of a
 * phone number. US numbers become "(217) 555-0100"; a leading "+" keeps the
 * number international, as "+" followed by its digits.
 */
export function formatPhoneNumber(input: string): string {
    const digits = input.replace(/\D/g, "");

    if (input.trim().startsWith("+")) {
        return `+${digits.slice(0, MAX_INTERNATIONAL_PHONE_DIGITS)}`;
    }

    const area = digits.slice(0, 3);
    const prefix = digits.slice(3, 6);
    const line = digits.slice(6, 10);
    // Punctuation is only added once the digits after it exist, so deleting
    // back through it never gets stuck.
    if (!area) return "";
    if (!prefix) return `(${area}`;
    if (!line) return `(${area}) ${prefix}`;
    return `(${area}) ${prefix}-${line}`;
}

// A North American area code or exchange: 2-9 first, and not an N11 service
// code such as 411 or 911.
const NANP_THREE_DIGITS = /^[2-9](?!11)\d{2}$/;

/**
 * A US number is ten digits whose area code and exchange follow the North
 * American Numbering Plan, so (000) 000-0000 or (123) 456-7890 are rejected.
 * Any other number is "+" and 8 to 15 digits, and country codes never start
 * with 0.
 */
export function isValidPhoneNumber(value: string): boolean {
    const digits = value.replace(/\D/g, "");
    if (value.trim().startsWith("+")) {
        return (
            digits.length >= 8 &&
            digits.length <= MAX_INTERNATIONAL_PHONE_DIGITS &&
            digits[0] !== "0"
        );
    }
    return (
        digits.length === 10 &&
        NANP_THREE_DIGITS.test(digits.slice(0, 3)) &&
        NANP_THREE_DIGITS.test(digits.slice(3, 6))
    );
}

// The same pattern as zod 3's z.string().email(), which Adonix uses to check
// registration emails. Yup's .email() is looser (it accepts "1@1"), so using it
// lets the form move on with an address the backend then rejects on save.
const EMAIL_REGEX =
    /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9-]*\.)+[A-Z]{2,}$/i;

/** True when Adonix will accept this email address. */
export function isValidEmail(value: string): boolean {
    return EMAIL_REGEX.test(value);
}
