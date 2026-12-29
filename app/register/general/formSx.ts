import { manrope } from "@/theme/fonts";

/** Label and helper text styles for a form on the registration scenes. */
export const registrationFormSx = {
    "& .MuiFormLabel-root": {
        color: "#FFF",
        textAlign: "left",
        fontFamily: `${manrope.style.fontFamily}, sans-serif`,
        fontSize: "20px",
        fontStyle: "normal",
        fontWeight: 400,
        lineHeight: "normal",
        "&.Mui-focused, &.Mui-error, &.Mui-disabled": {
            color: "#FFF"
        },
        "& > span": {
            fontFamily: `${manrope.style.fontFamily}, sans-serif`,
            fontSize: "20px",
            fontStyle: "normal",
            fontWeight: 400,
            lineHeight: "normal"
        }
    },
    "& .MuiFormLabel-root > .MuiTypography-root, & .MuiFormHelperText-root, & .MuiFormControlLabel-label":
        {
            color: "#FFF",
            fontFamily: `${manrope.style.fontFamily}, sans-serif`,
            fontSize: "16px",
            fontStyle: "normal",
            fontWeight: 400,
            lineHeight: "normal"
        }
} as const;
