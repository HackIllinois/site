"use client";

import CheckboxGroup from "@/components/CheckboxGroupMUI";
import RadioSelectGroup from "@/components/RadioSelectGroupMUI";
import TextInput from "@/components/TextInputMUI";
import { dietaryFromList, dietaryToList, selectDietary } from "@/util/dietary";
import {
    dietaryRestrictionsOptions,
    OTHER_DIETARY_RESTRICTION,
    shirtSizeOptions
} from "@/util/options";
import {
    profileInitialValues,
    profileValidationSchema
} from "@/util/validation";
import {
    Box,
    Button,
    FormControl,
    FormHelperText,
    FormLabel,
    Typography
} from "@mui/material";
import { useFormik } from "formik";
import { useCallback, useEffect, useRef, useState } from "react";

import ErrorSnackbar from "@/components/ErrorSnackbar/ErrorSnackbar";
import Loading from "@/components/Loading/Loading";
import { NO_REPLAY_CLASS, track } from "@/util/analytics";
import {
    loadAdmissionRSVP,
    loadProfile,
    updateProfile,
    uploadFile
} from "@/util/api";
import { AcceptAdmissionRSVPRequest } from "@/util/types";
import { useRouter } from "next/navigation";
import { AvatarCarousel } from "../profile/AvatarCarousel";
import { avatarItems } from "../profile/avatars";

// different styling for registration form inputs
const tabletFormInputSx = {
    text: {
        // override normal styling
        "& .MuiInputBase-input": { color: "#ffffff" },
        backgroundColor: "#00ff0015",
        border: "2px solid #04ff00",
        boxShadow: "inset 0 0 16px 0px #04ff00",
        "&.Mui-focused": {
            // Mui props needed because of the MUI component structure... the focus is on the input _inside_ this div
            backgroundColor: "#00ff0025", // lighter on focus
            boxShadow: "0 0 4px 2px #ffffff40, inset 0 0 16px 0px #04ff00" // subtle glow
        }
    },
    select: {
        // override normal styling
        backgroundColor: "#00ff0015",
        border: "2px solid #04ff00",
        boxShadow: "inset 0 0 16px 0px #04ff00",
        "&:hover": {
            backgroundColor: "#00ff0025", // lighter on hover
            boxShadow: "0 0 4px 2px #ffffff40, inset 0 0 16px 0px #04ff00" // subtle glow
        },
        "&.Mui-checked": {
            color: "transparent", // this affects the animation
            background: "transparent"
        },
        "&.Mui-checked:hover": {
            background: "transparent",
            boxShadow: "0 0 4px 2px #ffffff40, inset 0 0 16px 0px #04ff00" // subtle glow
        }
    }
};

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB (S3 limit)

/** Edits the profile that the RSVP created. The RSVP itself is at /rsvp. */
const ProfileSetup = () => {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [resumeFile, setResumeFile] = useState<File | null>(null);
    const [resumeError, setResumeError] = useState<string | null>(null);
    const [showErrorAlert, setShowErrorAlert] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const handleFileSelect = useCallback((file: File | null) => {
        if (!file) return;

        if (file.type !== "application/pdf") {
            setResumeFile(null);
            setResumeError("Please upload a PDF file.");
            track("resume_upload_failed", {
                location: "profile_setup",
                reason: "wrong_type"
            });
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            setResumeFile(null);
            setResumeError("File must be 2 MB or smaller.");
            track("resume_upload_failed", {
                location: "profile_setup",
                reason: "too_large"
            });
            return;
        }

        setResumeFile(file);
        setResumeError(null);
    }, []);

    const handleFileInputChange = (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0] ?? null;
        event.target.value = "";
        handleFileSelect(file);
    };

    const handleDrop = (event: React.DragEvent<HTMLElement>) => {
        event.preventDefault();
        const file = event.dataTransfer.files?.[0] ?? null;
        handleFileSelect(file);
    };

    const handleDragOver = (event: React.DragEvent<HTMLElement>) => {
        event.preventDefault();
    };

    const handleDropzoneClick = () => {
        fileInputRef.current?.click();
    };

    // get initial values from profile endpoint, if they exist
    const formik = useFormik({
        initialValues: profileInitialValues,
        validationSchema: profileValidationSchema,
        onSubmit: async values => {
            if (submitting) return;

            setSubmitting(true);
            try {
                if (resumeFile) await uploadFile(resumeFile);

                const body = {
                    displayName: values.displayName,
                    discordTag: values.discordTag,
                    avatarId: values.avatarId,
                    dietaryRestrictions: dietaryToList(values),
                    shirtSize: values.shirtSize
                } satisfies Partial<AcceptAdmissionRSVPRequest>;

                await updateProfile(body);
                track("profile_updated");

                // Redirect to profile page after successful submission
                router.push("/profile");
            } catch (error: unknown) {
                console.error("Error submitting profile:", error);
                setErrorMessage(
                    error instanceof Error
                        ? error?.message
                        : "Failed to submit profile. Please try again."
                );
                setShowErrorAlert(true);
            } finally {
                setSubmitting(false);
            }
        }
    });

    const handleSubmitWithValidation = async () => {
        let hasError = false;
        let firstErrorElement: HTMLElement | null = null;
        // Field names only, for analytics.
        const failedFields: string[] = [];

        // Validate other fields
        try {
            await profileValidationSchema.validate(formik.values, {
                abortEarly: false
            });
        } catch (error: any) {
            if (error.name === "ValidationError") {
                hasError = true;
                const touchedFields: any = {};
                error.inner.forEach((err: any) => {
                    if (err.path) touchedFields[err.path] = true;
                });
                formik.setTouched(touchedFields);
                failedFields.push(...Object.keys(touchedFields));

                // Get the first error field if we don't already have one from resume
                if (!firstErrorElement) {
                    const firstErrorPath = error.inner[0]?.path || error.path;
                    if (firstErrorPath) {
                        firstErrorElement = document.querySelector(
                            `[name="${firstErrorPath}"], [id="${firstErrorPath}"]`
                        ) as HTMLElement | null;
                    }
                }
            }
        }

        if (failedFields.length > 0) {
            track("profile_setup_validation_failed", { fields: failedFields });
        }

        // If there are any errors, scroll to the first one
        if (hasError && firstErrorElement) {
            firstErrorElement.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
            (firstErrorElement as any).focus?.();
            return;
        }

        formik.handleSubmit();
    };

    const { values, errors, touched, handleChange, setFieldValue } = formik;

    const loadRSVPData = async () => {
        try {
            const rsvpData = await loadAdmissionRSVP();

            if (!rsvpData.emailSent || rsvpData.status !== "ACCEPTED") {
                router.push("/rsvp-unavailable");
                return;
            }

            if (rsvpData.response !== "ACCEPTED") {
                router.push("/rsvp");
                return;
            }

            const profile = await loadProfile();
            const fileName = profile.avatarUrl.split("/").pop();
            const avatarId = fileName?.replace(".png", "") ?? "character1";

            formik.setValues({
                displayName: profile.displayName,
                discordTag: profile.discordTag,
                shirtSize: profile.shirtSize,
                ...dietaryFromList(profile.dietaryRestrictions),
                avatarId
            });

            track("profile_setup_viewed");
            setLoading(false);
        } catch (error: any) {
            if (
                error?.status === 404 ||
                error?.statusCode === 404 ||
                error.error === "NotFound"
            ) {
                router.push("/rsvp-unavailable");
            } else {
                console.error("Error loading RSVP data:", error);
                setErrorMessage(
                    error?.message ||
                        "Failed to load RSVP data. Please try again."
                );
                setShowErrorAlert(true);
                setLoading(false);
            }
        }
    };

    useEffect(() => {
        loadRSVPData();
    }, [router]);

    if (loading) return <Loading />;

    return (
        <>
            <Box
                className={NO_REPLAY_CLASS}
                sx={{
                    minHeight: "100vh",
                    width: "100vw",
                    height: "fit-content",
                    background: `url("/profile/background.svg") center / cover no-repeat`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    py: { xs: 14, sm: 20 }
                }}
            >
                <ErrorSnackbar
                    open={showErrorAlert}
                    onClose={() => setShowErrorAlert(false)}
                    message={errorMessage}
                />
                <Box
                    sx={{
                        maxWidth: "800px",
                        width: "100%",
                        position: "relative"
                    }}
                >
                    {/* Top bar graphic overlay */}
                    <Box
                        component="img"
                        src="/profile/top-bar.svg"
                        alt=""
                        sx={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            width: "100%",
                            marginLeft: "5px",
                            maxWidth: "800px",
                            height: "auto",
                            pointerEvents: "none",
                            zIndex: 4,
                            transform: "scale(1.202)",
                            display: {
                                xs: "none",
                                md: "block"
                            }
                        }}
                    />
                    <Box
                        sx={{
                            position: "relative",
                            width: "100%",
                            height: "fit-content",
                            // tablet coloring
                            border: { xs: "none", sm: "2px solid #00FF2B" },
                            borderTop: {
                                xs: "2px solid #00ff2b",
                                md: "none"
                            },
                            background: {
                                xs: "linear-gradient(0deg, rgba(0, 204, 3, .4) 0%, rgba(0, 229, 4, 0.40) 1.86%, rgba(0, 255, 4, 0.30) 3.73%, rgba(0, 153, 3, 0.15) 33.17%, rgba(0, 153, 3, 0.15) 70.67%, rgba(0, 255, 4, 0.30) 95.54%, rgba(0, 229, 4, 0.40) 99.12%)",
                                sm: "linear-gradient(0deg, rgba(0, 204, 3, .00) 0%, rgba(0, 153, 3, 0.15) 33.17%, rgba(0, 153, 3, 0.15) 70.67%, rgba(0, 255, 4, 0.30) 95.54%, rgba(0, 229, 4, 0.40) 99.12%)"
                            },
                            backdropFilter: "blur(5px)",
                            overflow: "hidden",
                            py: 5,
                            px: {
                                xs: 3,
                                md: 4
                            },
                            pb: {
                                xs: 5,
                                md: 20
                            },
                            display: "flex",
                            flexDirection: "column",
                            gap: 6,
                            zIndex: 1
                        }}
                    >
                        <Box
                            sx={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 3,
                                pt: 0
                            }}
                        >
                            <Box
                                sx={{
                                    mb: {
                                        xs: 2,
                                        md: 12
                                    }
                                }}
                            >
                                <Typography
                                    variant="h5"
                                    fontFamily={"Tsukimi Rounded, sans-serif"}
                                    sx={{
                                        color: "white", // Bright mint/green base
                                        fontWeight: 600,
                                        textShadow:
                                            "0 0 5px rgba(153, 255, 136, 0.8), 0 0 5px rgba(153, 255, 136, 0.4)",
                                        letterSpacing: "0.02em"
                                    }}
                                >
                                    {"Edit your profile"}
                                </Typography>

                                <Typography
                                    fontFamily={"Montserrat"}
                                    sx={{
                                        color: "#CCFFCC", // Softer light green
                                        fontWeight: 400,
                                        fontSize: "1.1rem",
                                        opacity: 0.9,
                                        mt: 1
                                    }}
                                >
                                    Update your information below:
                                </Typography>
                            </Box>

                            {/* tablet panel */}
                            <TextInput
                                name="displayName"
                                label="Display Name"
                                accentColor="#fff"
                                sublabel="(This will be shown to other hackers, on the leaderboard, and in our mobile apps)"
                                inputSx={tabletFormInputSx.text}
                                placeholderColor="rgba(255, 255, 255, 0.7)"
                                required
                                value={values.displayName}
                                onChange={handleChange}
                                error={
                                    !!touched.displayName &&
                                    Boolean(errors.displayName)
                                }
                                helperText={
                                    !!touched.displayName
                                        ? errors.displayName
                                        : ""
                                }
                                inputProps={{ maxLength: 200 }}
                            />
                            <TextInput
                                name="discordTag"
                                label="Discord Tag"
                                accentColor="#f0f0f0"
                                inputSx={tabletFormInputSx.text}
                                placeholderColor="rgba(255, 255, 255, 0.7)"
                                required
                                value={values.discordTag}
                                onChange={handleChange}
                                error={
                                    !!touched.discordTag &&
                                    Boolean(errors.discordTag)
                                }
                                helperText={
                                    !!touched.discordTag
                                        ? errors.discordTag
                                        : ""
                                }
                                inputProps={{ maxLength: 200 }}
                            />
                            <FormControl
                                fullWidth
                                error={Boolean(resumeError)}
                                sx={{ mb: 3 }}
                            >
                                <FormLabel
                                    id="resume-upload-label"
                                    sx={{
                                        color: "#ffffff"
                                    }}
                                >
                                    Upload Updated Resume
                                </FormLabel>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".pdf"
                                    style={{ display: "none" }}
                                    onChange={handleFileInputChange}
                                />
                                <Box
                                    component="button"
                                    type="button"
                                    name="resume-upload"
                                    aria-labelledby="resume-upload-label"
                                    aria-describedby={
                                        resumeError
                                            ? "resume-upload-error resume-upload-instructions"
                                            : "resume-upload-instructions"
                                    }
                                    onDrop={handleDrop}
                                    onDragOver={handleDragOver}
                                    onClick={handleDropzoneClick}
                                    sx={{
                                        width: "100%",
                                        display: "block",
                                        m: 0,
                                        mt: 1,
                                        font: "inherit",
                                        color: "inherit",
                                        border: resumeError
                                            ? "2px dashed #d32f2f"
                                            : "2px dashed #04ff00",
                                        borderRadius: "32px",
                                        padding: "2rem",
                                        textAlign: "center",
                                        cursor: "pointer",
                                        backgroundColor: "#00ff0015",
                                        boxShadow: resumeError
                                            ? "inset 0 0 16px 0px #d32f2f"
                                            : "inset 0 0 16px 0px #04ff00",
                                        transition: "all 0.3s ease",
                                        "&:hover": {
                                            backgroundColor: "#00ff0025",
                                            boxShadow: resumeError
                                                ? "0 0 4px 2px #ffffff40, inset 0 0 16px 0px #d32f2f"
                                                : "0 0 4px 2px #ffffff40, inset 0 0 16px 0px #04ff00"
                                        },
                                        "&:focus-visible": {
                                            outline: "2px solid #ffffff",
                                            outlineOffset: "3px",
                                            backgroundColor: "#00ff0025",
                                            boxShadow: resumeError
                                                ? "0 0 8px 2px #ffffff80, inset 0 0 16px 0px #d32f2f"
                                                : "0 0 8px 2px #ffffff80, inset 0 0 16px 0px #04ff00"
                                        }
                                    }}
                                >
                                    <Box
                                        component="span"
                                        id="resume-upload-instructions"
                                        sx={{ display: "block" }}
                                    >
                                        <Typography
                                            component="span"
                                            variant="body1"
                                            sx={{
                                                display: "block",
                                                color: "rgba(255, 255, 255, 0.9)",
                                                fontFamily: "Montserrat",
                                                mb: 1
                                            }}
                                        >
                                            Drag and drop PDF file here, or
                                            click to browse.
                                        </Typography>
                                        <Typography
                                            component="span"
                                            variant="body2"
                                            sx={{
                                                display: "block",
                                                color: "rgba(255, 255, 255, 0.7)",
                                                fontFamily: "Montserrat"
                                            }}
                                        >
                                            PDF, max 2 MB
                                        </Typography>
                                        {resumeFile && (
                                            <Typography
                                                component="span"
                                                variant="body2"
                                                sx={{
                                                    display: "block",
                                                    color: "#04ff00",
                                                    mt: 2,
                                                    fontFamily: "Montserrat",
                                                    fontWeight: 500
                                                }}
                                            >
                                                Selected: {resumeFile.name}
                                            </Typography>
                                        )}
                                    </Box>
                                </Box>
                                {resumeError && (
                                    <FormHelperText
                                        id="resume-upload-error"
                                        aria-live="polite"
                                        sx={{
                                            color: "#d32f2f",
                                            mt: 1,
                                            fontSize: "12px",
                                            marginLeft: "14px"
                                        }}
                                    >
                                        {resumeError}
                                    </FormHelperText>
                                )}
                            </FormControl>
                            <RadioSelectGroup
                                name="shirtSize"
                                label="Shirt Size"
                                accentColor="#26ed65"
                                inputSx={tabletFormInputSx.select}
                                row
                                required
                                options={shirtSizeOptions.map(option => ({
                                    label: option,
                                    value: option
                                }))}
                                value={values.shirtSize}
                                onChange={value => {
                                    setFieldValue("shirtSize", value);
                                }}
                                error={
                                    !!touched.shirtSize &&
                                    Boolean(errors.shirtSize)
                                }
                                helperText={
                                    !!touched.shirtSize ? errors.shirtSize : ""
                                }
                            />
                            <CheckboxGroup
                                name="dietaryRestrictions"
                                label="Food Allergies/Dietary Restrictions"
                                accentColor="#26ed65"
                                inputSx={tabletFormInputSx.select}
                                required
                                options={dietaryRestrictionsOptions.map(
                                    option => ({ label: option, value: option })
                                )}
                                value={values.dietaryRestrictions}
                                onChange={value =>
                                    setFieldValue(
                                        "dietaryRestrictions",
                                        selectDietary(
                                            values.dietaryRestrictions,
                                            value
                                        )
                                    )
                                }
                                error={
                                    !!touched.dietaryRestrictions &&
                                    Boolean(errors.dietaryRestrictions)
                                }
                                helperText={
                                    touched.dietaryRestrictions
                                        ? String(
                                              errors.dietaryRestrictions ?? ""
                                          )
                                        : ""
                                }
                            />
                            {values.dietaryRestrictions.includes(
                                OTHER_DIETARY_RESTRICTION
                            ) && (
                                <TextInput
                                    name="otherDietaryRestrictions"
                                    label="What are your other dietary restrictions?"
                                    accentColor="#f0f0f0"
                                    inputSx={tabletFormInputSx.text}
                                    required
                                    multiline
                                    minRows={3}
                                    value={values.otherDietaryRestrictions}
                                    onChange={handleChange}
                                    error={
                                        !!touched.otherDietaryRestrictions &&
                                        Boolean(errors.otherDietaryRestrictions)
                                    }
                                    helperText={
                                        touched.otherDietaryRestrictions
                                            ? errors.otherDietaryRestrictions
                                            : ""
                                    }
                                    inputProps={{ maxLength: 1000 }}
                                />
                            )}
                        </Box>
                        <Box>
                            <AvatarCarousel
                                items={avatarItems}
                                value={values.avatarId}
                                onChange={value =>
                                    setFieldValue("avatarId", value)
                                }
                            />
                        </Box>
                        <Box
                            sx={{
                                display: "flex",
                                flexDirection: {
                                    xs: "column-reverse",
                                    sm: "row"
                                },
                                justifyContent: "center",
                                alignItems: "center",
                                gap: 2,
                                mt: 4
                            }}
                        >
                            <Button
                                onClick={() => router.push("/profile")}
                                sx={{
                                    padding: "16px 48px",
                                    background: "transparent",
                                    border: "2px solid #ffffff",
                                    borderRadius: "50px",
                                    color: "#ffffff",
                                    fontFamily: '"Tsukimi Rounded", sans-serif',
                                    fontSize: "16px",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                    transition: "all 0.3s ease",
                                    textTransform: "uppercase",
                                    letterSpacing: "0.05em",
                                    "&:hover": {
                                        transform: "scale(1.03)",
                                        backgroundColor:
                                            "rgba(255, 255, 255, 0.1)",
                                        boxShadow:
                                            "0 4px 15px rgba(255, 255, 255, 0.3)"
                                    },
                                    "&:active": {
                                        transform: "translateY(0)"
                                    }
                                }}
                            >
                                Back
                            </Button>
                            <Button
                                onClick={handleSubmitWithValidation}
                                disabled={submitting}
                                sx={{
                                    padding: "16px 48px",
                                    background:
                                        "linear-gradient(135deg, #8EDB91 0%, #2AFF00 100%)",
                                    border: "2px solid #2AFF00",
                                    borderRadius: "50px",
                                    color: "#0a1a0a",
                                    fontFamily: '"Tsukimi Rounded", sans-serif',
                                    fontSize: "16px",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                    boxShadow:
                                        "0 4px 15px rgba(42, 255, 0, 0.4)",
                                    transition: "all 0.3s ease",
                                    textTransform: "uppercase",
                                    letterSpacing: "0.05em",
                                    "&:hover:not(:disabled)": {
                                        transform: "scale(1.03)",
                                        boxShadow:
                                            "0 6px 25px rgba(42, 255, 0, 0.6)"
                                    },
                                    "&:active:not(:disabled)": {
                                        transform: "translateY(0)"
                                    },
                                    "&:disabled": {
                                        opacity: 0.5,
                                        cursor: "not-allowed"
                                    }
                                }}
                            >
                                {submitting ? "Submitting..." : "Update"}
                            </Button>
                        </Box>
                    </Box>
                    {/* Bottom bar graphic overlay */}
                    <Box
                        component="img"
                        src="/profile/bottom-bar.svg"
                        alt=""
                        sx={{
                            position: "absolute",
                            bottom: "-100px",
                            left: 0,
                            width: "100%",
                            marginLeft: "5px",
                            maxWidth: "800px",
                            height: "auto",
                            pointerEvents: "none",
                            zIndex: 4,
                            transform: "scale(1.202)",
                            display: {
                                xs: "none",
                                md: "block"
                            }
                        }}
                    />
                </Box>
            </Box>
        </>
    );
};

export default ProfileSetup;
