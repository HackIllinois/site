import Box from "@mui/material/Box";
import { FormHelperText, SxProps, Theme } from "@mui/material";
import FormControl from "@mui/material/FormControl";
import FormLabel from "@mui/material/FormLabel";
import InputBase from "@mui/material/InputBase";
import Typography from "@mui/material/Typography";
import { useId } from "react";
import { BOX_SHADOW_FILTER } from "@/theme/shadows";
import { manrope } from "@/theme/fonts";

interface TextInputProps {
    name: string;
    id?: string;
    label: string;
    sublabel?: string;
    multiline?: boolean;
    characterLimit?: number;
    required?: boolean;
    placeholder?: string;
    // formik controls
    value?: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    error: boolean;
    helperText?: string;
    // extra props
    accentColor?: string;
    placeholderColor?: string;
    inputSx?: SxProps<Theme>;
    endAdornment?: React.ReactNode;
    [key: string]: unknown;
}

const TextInput: React.FC<TextInputProps> = ({
    name,
    id,
    label,
    sublabel,
    multiline = false,
    characterLimit,
    required = false,
    placeholder = "Type Here...",
    value,
    onChange,
    error,
    helperText = "",
    accentColor: _accentColor,
    placeholderColor = "#9E9E9E",
    inputSx = [],
    endAdornment,
    ...props
}) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const remaining = Math.max(0, (characterLimit ?? 0) - (value?.length ?? 0));
    const countId = `${inputId}-count`;
    const helperId = `${inputId}-helper`;
    const describedBy = [
        helperText && helperId,
        characterLimit !== undefined && countId
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <FormControl fullWidth error={error}>
            <FormLabel
                htmlFor={inputId}
                sx={{
                    color: "#ffffff",
                    mb: 1,
                    fontWeight: 400
                }}
            >
                <span
                    style={{
                        marginRight: required ? "14px" : "8px"
                    }}
                >
                    {label}
                </span>
                {required && (
                    <span
                        style={{
                            color: "#ffffff",
                            position: "absolute",
                            marginLeft: "-13px",
                            fontWeight: 500
                        }}
                    >
                        *
                    </span>
                )}
                <Typography
                    component="span"
                    variant="body2"
                    sx={{
                        color: "#c4c4c4ff",
                        fontFamily: `${manrope.style.fontFamily}, sans-serif`,
                        fontStyle: "oblique",
                        whiteSpace: "pre-line"
                    }}
                >
                    {sublabel}
                </Typography>
            </FormLabel>
            <Box sx={{ filter: BOX_SHADOW_FILTER }}>
                <InputBase
                    id={inputId}
                    name={name}
                    aria-describedby={describedBy || undefined}
                    value={value}
                    onChange={onChange}
                    multiline={multiline}
                    placeholder={placeholder}
                    {...props}
                    endAdornment={
                        characterLimit === undefined ? (
                            endAdornment
                        ) : (
                            <Typography
                                id={countId}
                                component="span"
                                variant="caption"
                                sx={theme => ({
                                    position: "absolute",
                                    right: theme.spacing(2.5),
                                    bottom: theme.spacing(1),
                                    color: "text.secondary",
                                    pointerEvents: "none"
                                })}
                            >
                                {remaining}{" "}
                                {remaining === 1 ? "character" : "characters"}{" "}
                                left
                            </Typography>
                        )
                    }
                    sx={[
                        theme => ({
                            width: "100%",
                            backgroundColor: "#ffffff",
                            clipPath:
                                "polygon(12px 0%, calc(100% - 12px) 0%, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0% calc(100% - 12px), 0% 12px)",
                            px: multiline ? 2.5 : 3,
                            py: multiline ? 2 : 0.5,
                            ...(characterLimit !== undefined && { pb: 4.5 }),
                            color: "#000",
                            fontFamily:
                                "var(--font-manrope), Manrope, sans-serif",
                            fontSize: "20px",
                            fontStyle: "normal",
                            fontWeight: 400,
                            lineHeight: "normal",
                            //border: "2px solid #ffffff",
                            "&.Mui-focused": {
                                // Mui props needed because of the MUI component structure... the focus is on the input _inside_ this div
                                backgroundColor: "#ffffff" // lighter on focus
                                //boxShadow: "0 0 4px 2px #ffffff40" // subtle glow
                            },
                            "&.Mui-error": {
                                borderColor: theme.palette.error.main
                            }
                        }),
                        ...(Array.isArray(inputSx) ? inputSx : [inputSx])
                    ]}
                    slotProps={{
                        // for some reason you can't access the placeholder from general sx, hit the input slot directly
                        input: {
                            ...(characterLimit !== undefined && {
                                maxLength: characterLimit
                            }),
                            sx: {
                                "::placeholder": {
                                    color: placeholderColor,
                                    opacity: 1,
                                    fontFamily:
                                        "var(--font-manrope), Manrope, sans-serif",
                                    fontSize: "20px",
                                    fontStyle: "normal",
                                    fontWeight: 400,
                                    lineHeight: "normal"
                                },
                                "&:-webkit-autofill, &:-webkit-autofill:hover, &:-webkit-autofill:focus":
                                    {
                                        WebkitBoxShadow:
                                            "0 0 0 1000px #ffffff inset", // same as your bg
                                        WebkitTextFillColor: "#000"
                                    }
                            }
                        }
                    }}
                />
            </Box>
            {helperText && (
                <FormHelperText
                    id={helperId}
                    sx={{ mt: 0.5, color: "#ffffff" }}
                >
                    {helperText}
                </FormHelperText>
            )}
        </FormControl>
    );
};

export default TextInput;
