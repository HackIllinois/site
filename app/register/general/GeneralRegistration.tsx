"use client";
import { createQuestionTiming } from "@/util/registration/questionTiming";
import { recallResume } from "@/util/registration/resumeMemory";
import NavigationButton from "@/components/Form/NavigationButton/NavigationButton";
import {
    draftValidationSchemas,
    hydrateDraftFormValues,
    initialValues,
    validationSchemas,
    valuesToDraftContent
} from "@/util/validation";
import {
    Alert,
    Box,
    Paper,
    Snackbar,
    Stack,
    useMediaQuery
} from "@mui/material";
import { useFormik } from "formik";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Yup from "yup";
import AppQuestions from "./formPages/AppQuestions";
import AttendingHack from "./formPages/AttendingHack";
import BackgroundInfo from "./formPages/BackgroundInfo";
import Confirmation from "./formPages/Confirmation";
import PersonalInfo from "./formPages/PersonalInfo";
import Review from "./formPages/Review";

import Loading from "@/components/Loading/Loading";
import RegistrationBackground from "@/components/RegistrationBackground/RegistrationBackground";
import { useRegistrationAuth } from "@/hooks/use-registration-auth";
import theme from "@/theme";
import { manrope } from "@/theme/fonts";
import {
    AnalyticsEvents,
    analyticsUserId,
    createActiveTimer,
    setAnalyticsContext,
    track
} from "@/util/analytics";
import {
    claimPendingReferral,
    getUserInfo,
    loadSubmission,
    loadDraft,
    saveDraft,
    submitDraft,
    subscribe
} from "@/util/api";
import { isValidEmail } from "@/util/helpers";
import RegistrationStepper from "./components/RegistrationStepper";
import { page_slugs, REGISTRATION_YEAR, steps } from "./constants/registration";
import GithubAuthPage from "./formPages/GithubAuthPage";
import { useRegistrationSteps } from "./hooks/use-registration-steps";
import { scrollToLastInvalidField } from "./scrollToLastInvalidField";

const enrollInApplicantNewsletters = (email?: string) => {
    if (!email) return;

    const lists = ["hackillinois2027_interest", "2027_applicants"];
    void Promise.allSettled(lists.map(list => subscribe(list, email))).then(
        results => {
            results.forEach((result, i) => {
                if (result.status === "rejected") {
                    console.error(
                        `[newsletter] Failed to add applicant to ${lists[i]}:`,
                        result.reason
                    );
                }
            });
        }
    );
};

type StepVia = AnalyticsEvents["registration_step_viewed"]["via"];

export const GeneralRegistration = () => {
    const [showSaveAlert, setShowSaveAlert] = useState(false);
    const [showErrorAlert, setShowErrorAlert] = useState(false);
    const [showClickOffAlert, setShowClickOffAlert] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const saveTimeoutRef = useRef<NodeJS.Timeout>(null); // stores ten-second-delay autosave
    const submittingRef = useRef(false);
    const [isLoadingComponent, setIsLoadingComponent] = useState(true);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const registrationAuth = useRegistrationAuth({});
    const [loadFailed, setLoadFailed] = useState(false);

    const {
        maxStep,
        currentStep,
        setCurrentStep,
        handleNext,
        handleGoToStep,
        handleBack,
        skipToStep
    } = useRegistrationSteps(validationSchemas, isSubmitted);

    const renderStepContent = (step: number, formik: any) => {
        switch (step) {
            case 0:
                return (
                    <PersonalInfo
                        formik={formik}
                        accentColor={steps[currentStep].color}
                    />
                );
            case 1:
                return (
                    <BackgroundInfo
                        formik={formik}
                        accentColor={steps[currentStep].color}
                    />
                );
            case 2:
                return (
                    <AppQuestions
                        formik={formik}
                        accentColor={steps[currentStep].color}
                    />
                );
            case 3:
                return (
                    <AttendingHack
                        formik={formik}
                        accentColor={steps[currentStep].color}
                    />
                );
            case 4:
                return (
                    <Review
                        formik={formik}
                        onEditStep={step => {
                            stepViaRef.current = "edit";
                            setCurrentStep(step);
                        }}
                        accentColor={steps[currentStep].color}
                    />
                );
            case 5:
                return <Confirmation />;
            default:
                return <div>Unknown step</div>;
        }
    };

    const [loadedDraft, setLoadedDraft] = useState(false);

    // Analytics bookkeeping. Refs, so that tracking never causes a render.
    /** How the applicant got to the step that is about to show. */
    const stepViaRef = useRef<StepVia>("resume");
    /** Clicks on Next (or Submit) on the current step. */
    const stepAttemptsRef = useRef(0);
    const stepTimerRef = useRef<ReturnType<typeof createActiveTimer>>(null);
    const lastFieldRef = useRef<string | null>(null);
    const openedTrackedRef = useRef(false);
    const questionTiming =
        useRef<ReturnType<typeof createQuestionTiming>>(undefined);
    /** The applicant started this visit from a saved draft. */
    const resumedRef = useRef(false);

    const trackOpened = (
        state: AnalyticsEvents["registration_opened"]["state"],
        step: number
    ) => {
        if (openedTrackedRef.current) return;
        openedTrackedRef.current = true;
        resumedRef.current = state === "draft";
        questionTiming.current = createQuestionTiming(
            analyticsUserId(),
            REGISTRATION_YEAR
        );
        track("registration_opened", { state, step: page_slugs[step] });
    };

    const trackStepCompleted = () => {
        track("registration_step_completed", {
            step: page_slugs[currentStep],
            active_ms: stepTimerRef.current?.elapsed() ?? 0,
            attempts: stepAttemptsRef.current
        });
    };

    /** Field names that failed validation. Names only, never values. */
    const failedFields = (error: Yup.ValidationError) => [
        ...new Set(
            (error.inner.length ? error.inner : [error])
                .map(err => err.path)
                .filter((path): path is string => Boolean(path))
        )
    ];

    const formik = useFormik({
        initialValues,
        validationSchema: validationSchemas[currentStep],
        onSubmit: () => {}
    });

    // The visitor is signed in: record the referral link they came through,
    // if any. This does not wait for the form and cannot fail it.
    useEffect(() => {
        if (registrationAuth.authenticated) void claimPendingReferral();
    }, [registrationAuth.authenticated]);

    const handleLoadDraft = useCallback(async () => {
        setIsLoadingComponent(true);
        setLoadedDraft(false);
        setLoadFailed(false);

        if (!registrationAuth.authenticated) {
            setIsLoadingComponent(false);
            return;
        }

        try {
            const submission = await loadSubmission();
            if (submission) {
                formik.setValues(hydrateDraftFormValues(submission));
                setIsSubmitted(true);
                skipToStep(steps.length - 1);
                setIsLoadingComponent(false);
                trackOpened("submitted", steps.length - 1);
                return;
            }
        } catch (error: any) {
            // Only show error if it's not a 404 (no submission exists yet)
            if (error?.error !== "NotFound") {
                console.error("Failed to load submission:", error);
                setErrorMessage(
                    "Failed to load your submission: " + (error?.message || "")
                );
                setShowErrorAlert(true);
                setIsLoadingComponent(false);
                setLoadFailed(true);
                return;
            }
        }
        try {
            const draft = await loadDraft();

            const hydrated = hydrateDraftFormValues(draft);
            const savedResume = recallResume(draft.userId);
            const values = savedResume
                ? { ...hydrated, hasResume: true, resumeFileName: savedResume }
                : hydrated;
            formik.setValues(values);

            let furthestValidPage = 0;
            for (let i = 0; i < steps.length - 2; i++) {
                try {
                    await validationSchemas[i].validate(values);
                    furthestValidPage = i + 1;
                } catch {
                    // Validation failed, stop here
                    console.log("Failed at", i);
                    break;
                }
            }

            skipToStep(furthestValidPage);

            setLoadedDraft(true);
            setIsLoadingComponent(false);
            trackOpened("draft", furthestValidPage);
        } catch (error: any) {
            // Only show error if it's not a 404 (no draft exists yet)
            if (error?.error !== "NotFound") {
                console.error("Failed to load draft:", error);
                setErrorMessage(
                    "Failed to load your draft: " + (error?.message || "")
                );
                setShowErrorAlert(true);
                setIsLoadingComponent(false);
                setLoadFailed(true);
                return;
            }
            setLoadedDraft(true);
            setIsLoadingComponent(false);
            trackOpened("new", 0);
        }
    }, [formik, skipToStep, registrationAuth.authenticated]);

    const handleSave = useCallback(async () => {
        // trying to save a new draft once the thing is submitted shows an error toasty
        if (submittingRef.current || isSubmitted) return;
        if (currentStep === steps.length - 1) return;
        if (!loadedDraft || isSaving) return;
        // Ensure that the data is correctly formatted before autosaving.

        const draftContent = valuesToDraftContent(formik.values);
        try {
            await draftValidationSchemas[currentStep].validate(formik.values, {
                abortEarly: false
            });
        } catch {
            setShowClickOffAlert(true);
            return;
        }

        setShowClickOffAlert(false);

        try {
            if (!registrationAuth.authenticated) {
                return;
            }
            setIsSaving(true);
            await saveDraft(draftContent);
            setShowClickOffAlert(false);
            setShowSaveAlert(true);
            setIsSaving(false);
        } catch (error: any) {
            console.error("Failed to save draft:", error);
            setIsSaving(false);
            setErrorMessage(
                error?.message ||
                    "Failed to save your progress. Please try again."
            );
            setShowErrorAlert(true);
        }
    }, [
        loadedDraft,
        isSaving,
        formik.values,
        isSubmitted,
        currentStep,
        registrationAuth.authenticated
    ]);

    // Bumped after a failed step change. The scroll runs in an effect so it
    // sees the error states that setTouched rendered.
    const [invalidFieldScrollRequest, setInvalidFieldScrollRequest] =
        useState(0);
    const requestScrollToLastInvalidField = () =>
        setInvalidFieldScrollRequest(n => n + 1);

    useEffect(() => {
        if (invalidFieldScrollRequest > 0) scrollToLastInvalidField();
    }, [invalidFieldScrollRequest]);

    const handleNextOrSubmit = async () => {
        const isSubmitStep = currentStep === steps.length - 2;
        stepAttemptsRef.current += 1;
        if (isSubmitStep) track("registration_submit_attempted");

        try {
            await validationSchemas[currentStep].validate(formik.values, {
                abortEarly: false
            });
        } catch (error: unknown) {
            if (error instanceof Yup.ValidationError) {
                track("registration_validation_failed", {
                    step: page_slugs[currentStep],
                    fields: failedFields(error),
                    trigger: isSubmitStep ? "submit" : "next"
                });
                const touchedFields: any = {};
                error.inner.forEach(err => {
                    if (err.path) touchedFields[err.path] = true;
                });
                await formik.setTouched(touchedFields);
                requestScrollToLastInvalidField();
            }
            return;
        }

        if (currentStep === steps.length - 2) {
            if (isSaving) {
                // This shouldn't happen. The submit button is disabled while saving.
                return;
            }

            for (let step = 0; step < currentStep; step++) {
                if (!(await validationSchemas[step].isValid(formik.values))) {
                    track("registration_submit_blocked", {
                        step: page_slugs[step]
                    });
                    stepViaRef.current = "back";
                    setCurrentStep(step);
                    setErrorMessage(
                        "Please complete this section before submitting."
                    );
                    setShowErrorAlert(true);
                    return;
                }
            }

            submittingRef.current = true;
            // clear pending save timer
            if (saveTimeoutRef.current != null) {
                clearTimeout(saveTimeoutRef.current);
                saveTimeoutRef.current = null;
            }
            setShowClickOffAlert(false);
            setIsLoadingComponent(true);

            let submittingUserId: string | undefined;
            try {
                const body = valuesToDraftContent(formik.values);
                // Optional here, but adonix requires the key on submit.
                body.vcInvolvement ??= [];
                // ponytail: Adonix still requires a nonempty string on submit.
                // Drop this fallback when the submitted schema makes it optional.
                body.hardwareInterest ||= "Not collected in registration";
                // ponytail: Older Adonix releases still require email in the submit body.
                // Drop the profile lookup when those releases are out of service.
                const { email, userId } = await getUserInfo();
                if (!email || !isValidEmail(email)) {
                    throw new Error(
                        "Your sign-in account needs a valid email address to submit your application."
                    );
                }
                submittingUserId = userId;
                const submission = await submitDraft({ ...body, email });
                enrollInApplicantNewsletters(submission.email);
                setIsSubmitted(true);
                trackSubmitted(submission.userId);
            } catch (error: any) {
                // A failed response can arrive after the application has been saved.
                const submission = submittingUserId
                    ? await loadSubmission().catch(() => null)
                    : null;
                if (submission && submission.userId === submittingUserId) {
                    formik.setValues(hydrateDraftFormValues(submission));
                    if (error?.error !== "AlreadySubmitted") {
                        enrollInApplicantNewsletters(submission.email);
                    }
                    setIsSubmitted(true);
                    trackSubmitted(submission.userId);
                    stepViaRef.current = "next";
                    skipToStep(steps.length - 1);
                    return;
                }
                submittingRef.current = false;
                console.error("Failed to submit draft:", error);
                setErrorMessage(
                    error?.message ||
                        "Failed to submit your application. Please try again."
                );
                setShowErrorAlert(true);
                return;
            } finally {
                setIsLoadingComponent(false);
            }
        }
        if (!isSubmitStep) trackStepCompleted();
        stepViaRef.current = "next";
        await handleNext(formik.values, formik.setTouched);
    };

    const trackSubmitted = (userId: string) => {
        trackStepCompleted();
        track("registration_submitted", {
            pro: Boolean(formik.values.pro),
            resumed: resumedRef.current,
            ...questionTiming.current?.submitted(userId)
        });
    };

    // Starts the clock for the time spent on each step.
    useEffect(() => {
        const timer = createActiveTimer();
        stepTimerRef.current = timer;
        return () => {
            timer.stop();
            setAnalyticsContext({
                registration_step: null,
                registration_last_field: null
            });
        };
    }, []);

    // One "step viewed" event each time a step shows, after the first load.
    const formReady = loadedDraft || isSubmitted;
    useEffect(() => {
        if (!formReady) return;
        const step = page_slugs[currentStep];
        // Added to every later event, so that the automatic page-leave event
        // says which step and field the applicant was on when they left.
        setAnalyticsContext({
            registration_step: step,
            registration_last_field: null
        });
        track("registration_step_viewed", { step, via: stepViaRef.current });
        // A step change that no button asked for came from the URL hash.
        stepViaRef.current = "hash";
        stepAttemptsRef.current = 0;
        stepTimerRef.current?.restart();
        lastFieldRef.current = null;
        if (step === "application-questions" && stepTimerRef.current) {
            return questionTiming.current?.watch(stepTimerRef.current);
        }
    }, [currentStep, formReady]);

    /** Records the name of the form field that has focus. Never its value. */
    const handleFieldFocus = (event: React.FocusEvent<HTMLElement>) => {
        let element: HTMLElement | null = event.target;
        while (element && element !== event.currentTarget) {
            const field = [element.getAttribute("name"), element.id].find(
                key => key && key in formik.values
            );
            if (field) {
                if (field !== lastFieldRef.current) {
                    lastFieldRef.current = field;
                    setAnalyticsContext({ registration_last_field: field });
                }
                return;
            }
            element = element.parentElement;
        }
    };

    useEffect(() => {
        if (currentStep >= steps.length - 1) {
            setShowClickOffAlert(false);
            return;
        }
        setShowClickOffAlert(true);
        // save modified values after a delay
        const timeout = setTimeout(() => {
            handleSave();
        }, 10_000);
        saveTimeoutRef.current = timeout;
        return () => clearTimeout(timeout);
        // changing currentStep (i.e. changing section/subpage)
        // triggers a different useEffect (below)
    }, [formik.values, registrationAuth.authenticated]);

    useEffect(() => {
        // Don't autosave on the confirmation page.
        // This ensures that the user won't see an error when they submit.
        if (currentStep >= steps.length - 1) return;
        // we've just changed currentStep (section) -- autosave the values
        // immediately, then clear the 10-second-delay autosave so the user
        // doesn't see the popup twice
        if (saveTimeoutRef.current != null) {
            clearTimeout(saveTimeoutRef.current);
            saveTimeoutRef.current = null;
        }
        handleSave();
    }, [currentStep]);

    useEffect(() => {
        handleLoadDraft();
    }, [registrationAuth.authenticated]);

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
        e.preventDefault();
        (e as any).returnValue = "";
    };

    useEffect(() => {
        if (!registrationAuth.authenticated) return;
        if (!showClickOffAlert) {
            window.removeEventListener("beforeunload", handleBeforeUnload);
            return;
        }
        window.addEventListener("beforeunload", handleBeforeUnload);
        return () =>
            window.removeEventListener("beforeunload", handleBeforeUnload);
    }, [showClickOffAlert, registrationAuth.authenticated]);

    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
    const isConfirmation = currentStep === steps.length - 1;

    const handleGoToStepViaStepper = async (step: number) => {
        stepViaRef.current = "stepper";
        try {
            const result = await handleGoToStep(
                formik.values,
                step,
                formik.setTouched
            );
            if (result) {
                setCurrentStep(step);
            } else {
                stepViaRef.current = "hash";
            }
        } catch (error: unknown) {
            stepViaRef.current = "hash";
            if (error instanceof Yup.ValidationError) {
                track("registration_validation_failed", {
                    step: page_slugs[currentStep],
                    fields: failedFields(error),
                    trigger: "stepper"
                });
            }
            setShowErrorAlert(true);
            setErrorMessage(
                "Please complete and correct all required fields before proceeding."
            );
            requestScrollToLastInvalidField();
        }
    };

    if (registrationAuth.loadError || loadFailed) {
        return (
            <Alert
                severity="error"
                action={
                    <button onClick={() => window.location.reload()}>
                        Try again
                    </button>
                }
            >
                {registrationAuth.loadError || errorMessage}
            </Alert>
        );
    }
    if (isLoadingComponent || registrationAuth.isLoading) return <Loading />;
    if (!registrationAuth.authenticated) return <GithubAuthPage />;

    return (
        <main className={"screen"}>
            <Snackbar
                open={showSaveAlert}
                autoHideDuration={3000}
                anchorOrigin={{ vertical: "top", horizontal: "center" }}
                onClose={(event, reason) => {
                    if (reason === "clickaway") return;
                    // ^ ignore clicking outside -- this setting is necessary on small web
                    // as the snackbar unmounting when it closes on clickaway interrupts (?)
                    // the click event and prevents it from affecting inputs
                    setShowSaveAlert(false);
                }}
            >
                <Alert
                    onClose={() => setShowSaveAlert(false)}
                    severity="success"
                    sx={{ width: "100%" }}
                >
                    Your progress has been saved!
                </Alert>
            </Snackbar>
            <Snackbar
                open={showErrorAlert}
                autoHideDuration={5000}
                onClose={() => setShowErrorAlert(false)}
                anchorOrigin={{ vertical: "top", horizontal: "center" }}
            >
                <Alert
                    onClose={() => setShowErrorAlert(false)}
                    severity="error"
                    sx={{ width: "100%" }}
                >
                    {errorMessage}
                </Alert>
            </Snackbar>
            <Box
                sx={{
                    position: "relative",
                    // Keep the footer position steady as Safari’s toolbar changes.
                    minHeight: isConfirmation ? "100lvh" : "100dvh",
                    width: "100%",
                    pb: "50px"
                }}
            >
                {/* Fixed full-viewport layer so scrolling the form still shows
                    the stage sunset, crossfaded between steps. */}
                <RegistrationBackground
                    background={steps[currentStep]}
                    shadeColor={steps[currentStep].shadeColor}
                    shadeOpacity={0.65}
                    stableViewport={isConfirmation}
                    next={steps[currentStep + 1] ?? null}
                />
                <Paper
                    elevation={0}
                    sx={{
                        backgroundColor: "rgba(255, 255, 255,0)",
                        height: "100%",
                        mx: "auto",
                        maxWidth: "1200px"
                    }}
                >
                    <RegistrationStepper
                        currentStep={currentStep}
                        maxStep={maxStep}
                        onGoToStep={handleGoToStepViaStepper}
                    />
                    <Box
                        sx={{
                            "--registration-title-shadow":
                                steps[currentStep].titleShadowColor,
                            pt: { xs: 3, md: 5 },
                            mb: 4,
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
                        }}
                        onFocusCapture={handleFieldFocus}
                    >
                        {renderStepContent(currentStep, formik)}
                    </Box>

                    <Stack
                        direction={"row"}
                        justifyContent={
                            currentStep === 0 ? "flex-end" : "space-between"
                        } // Personal info page has one arrow
                        alignItems="center"
                        gap={{ xs: "24px", md: "0px" }}
                        mt={10}
                        mb={8}
                        mr={4}
                        ml={4}
                    >
                        {/* Left arrow */}
                        {currentStep > 0 && currentStep < steps.length - 1 && (
                            <NavigationButton
                                text={
                                    isMobile
                                        ? "BACK"
                                        : steps[currentStep - 1].navLabel
                                }
                                theme={steps[currentStep].buttonTheme}
                                onClick={() => {
                                    stepViaRef.current = "back";
                                    handleBack();
                                }}
                                disabled={currentStep === 0}
                                type="button"
                                isMobile={isMobile}
                            />
                        )}

                        {/* Right arrow */}
                        {currentStep < steps.length - 1 && (
                            <NavigationButton
                                text={
                                    currentStep === steps.length - 2
                                        ? "SUBMIT FORM"
                                        : isMobile
                                          ? "NEXT"
                                          : steps[currentStep + 1].navLabel
                                }
                                submitPlank={currentStep === steps.length - 2}
                                theme={steps[currentStep].buttonTheme}
                                pointRight={true}
                                isMobile={isMobile}
                                onClick={() => handleNextOrSubmit()}
                                disabled={isSaving}
                                type="button"
                            />
                        )}
                    </Stack>
                </Paper>
            </Box>
        </main>
    );
};
