"use client";

import RegistrationStepper from "@/app/register/general/components/RegistrationStepper";
import { registrationFormSx } from "@/app/register/general/formSx";
import { scrollToLastInvalidField } from "@/app/register/general/scrollToLastInvalidField";
import ErrorSnackbar from "@/components/ErrorSnackbar/ErrorSnackbar";
import NavigationButton from "@/components/Form/NavigationButton/NavigationButton";
import Loading from "@/components/Loading/Loading";
import RegistrationBackground from "@/components/RegistrationBackground/RegistrationBackground";
import theme from "@/theme";
import { NO_REPLAY_CLASS, track } from "@/util/analytics";
import {
    acceptAdmissionRSVP,
    canUseDirectory,
    declineAdmissionRSVP,
    loadAdmissionRSVP,
    loadSubmission,
    loadTravelBookings,
    postAuthRefresh,
    publishDirectoryProfile
} from "@/util/api";
import { dietaryToList } from "@/util/dietary";
import type {
    AcceptAdmissionRSVPRequest,
    RegistrationApplicationSubmitted,
    RsvpFormValues,
    RSVPInfo,
    TravelBooking
} from "@/util/types";
import { rsvpDetailsSchema, rsvpInitialValues } from "@/util/validation";
import { Alert, Box, Button, Stack, useMediaQuery } from "@mui/material";
import { useFormik } from "formik";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import * as Yup from "yup";
import ConfirmDialog from "./components/ConfirmDialog";
import {
    formatDeadline,
    isUiucSchool,
    offeredReimbursement,
    rsvpSteps
} from "./constants";
import { clearRsvpDraft, loadRsvpDraft, saveRsvpDraft } from "./draft";
import Decision from "./steps/Decision";
import Declined from "./steps/Declined";
import Details from "./steps/Details";
import Share from "./steps/Share";
import Travel from "./steps/Travel";

const SIGN_IN_ERRORS = ["NoToken", "TokenExpired", "TokenInvalid"];

const isPast = (deadline?: string | null) =>
    Boolean(deadline) && Date.now() > Date.parse(deadline!);

const isNotFound = (error: any) =>
    error?.status === 404 ||
    error?.statusCode === 404 ||
    error?.error === "NotFound";

const buildAcceptRequest = (
    values: RsvpFormValues
): AcceptAdmissionRSVPRequest => ({
    displayName: values.displayName.trim(),
    discordTag: values.discordTag.trim(),
    avatarId: values.avatarId,
    dietaryRestrictions: dietaryToList(values),
    shirtSize: values.shirtSize,
    githubUsername: values.githubUsername.trim()
});

const ticketName = (application: RegistrationApplicationSubmitted | null) =>
    [
        application?.preferredName || application?.firstName,
        application?.lastName
    ]
        .map(part => part?.trim())
        .filter(Boolean)
        .join(" ");

/**
 * The RSVP of an admitted hacker: decision, details, travel (other schools
 * only) and share. "Yes" is sent to Adonix only after the last required step,
 * so a hacker who stops halfway keeps the response PENDING.
 */
const RsvpFlow = () => {
    const router = useRouter();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    const [rsvp, setRsvp] = useState<RSVPInfo | null>(null);
    const [application, setApplication] =
        useState<RegistrationApplicationSubmitted | null>(null);
    const [directoryOpen, setDirectoryOpen] = useState(false);
    const [bookings, setBookings] = useState<TravelBooking[]>([]);
    const [bookingPending, setBookingPending] = useState(false);
    const [bookingError, setBookingError] = useState("");

    const [currentStep, setCurrentStep] = useState(0);
    const [maxStep, setMaxStep] = useState(0);
    const [loadError, setLoadError] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [errorOpen, setErrorOpen] = useState(false);
    const [declineOpen, setDeclineOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [directoryFailed, setDirectoryFailed] = useState(false);
    const [scrollRequest, setScrollRequest] = useState(0);

    const formik = useFormik<RsvpFormValues>({
        initialValues: rsvpInitialValues,
        validationSchema: rsvpDetailsSchema,
        onSubmit: () => {}
    });
    const { values } = formik;

    const reimbursement = offeredReimbursement(
        rsvp?.reimbursementValue ?? 0,
        application?.school
    );
    const reimbursed = reimbursement !== null;
    const steps = useMemo(() => rsvpSteps(reimbursed), [reimbursed]);
    const accepted = rsvp?.response === "ACCEPTED";
    const closed = isPast(rsvp?.rsvpDeadline);
    const deadline = formatDeadline(rsvp?.rsvpDeadline);
    const step = steps[currentStep];
    const isSubmitStep = currentStep === steps.length - 2;

    const showError = (error: any, fallback: string) => {
        setErrorMessage(error?.message || fallback);
        setErrorOpen(true);
    };

    const goTo = (next: number) => {
        setCurrentStep(next);
        setMaxStep(max => Math.max(max, next));
        window.scrollTo(0, 0);
    };

    const loadedRef = useRef(false);
    useEffect(() => {
        if (loadedRef.current) return;
        loadedRef.current = true;

        const load = async () => {
            const [rsvpInfo, submission] = await Promise.all([
                loadAdmissionRSVP(),
                loadSubmission()
            ]);

            if (!rsvpInfo.emailSent || rsvpInfo.status !== "ACCEPTED") {
                track("rsvp_blocked", {
                    reason: rsvpInfo.emailSent ? "not_accepted" : "no_decision"
                });
                router.replace("/rsvp-unavailable");
                return;
            }

            const offered =
                offeredReimbursement(
                    rsvpInfo.reimbursementValue,
                    submission.school
                ) !== null;
            const lastStep = rsvpSteps(offered).length - 1;

            if (rsvpInfo.response === "ACCEPTED") {
                setCurrentStep(lastStep);
                setMaxStep(lastStep);
            } else if (rsvpInfo.response === "PENDING") {
                const [open, uploaded] = await Promise.all([
                    canUseDirectory(),
                    // Without the list, the travel step starts empty.
                    offered ? loadTravelBookings().catch(() => []) : []
                ]);
                setDirectoryOpen(open);
                setBookings(uploaded);

                const draft = loadRsvpDraft(rsvpInfo.userId);
                if (draft) {
                    await formik.setValues(draft.values, false);
                    const detailsDone = rsvpDetailsSchema.isValidSync(
                        draft.values
                    );
                    // After the deadline only the decision step is left.
                    const resumeAt = isPast(rsvpInfo.rsvpDeadline)
                        ? 0
                        : Math.min(draft.step, detailsDone ? lastStep - 1 : 1);
                    setCurrentStep(resumeAt);
                    setMaxStep(resumeAt);
                } else {
                    await formik.setFieldValue(
                        "displayName",
                        submission.preferredName || submission.firstName || "",
                        false
                    );
                }

                track("rsvp_viewed", {
                    track: rsvpInfo.admittedPro ? "pro" : "general",
                    reimbursement: offered
                        ? "offered"
                        : !isUiucSchool(submission.school ?? "") &&
                            submission.requestTravelReimbursement
                          ? "waitlist"
                          : "none"
                });
            }
            setApplication(submission);
            setRsvp(rsvpInfo);
        };

        load().catch((error: any) => {
            // The browser is already on its way to the sign-in page.
            if (SIGN_IN_ERRORS.includes(error?.error)) return;
            if (isNotFound(error)) {
                track("rsvp_blocked", { reason: "not_found" });
                router.replace("/rsvp-unavailable");
                return;
            }
            console.error("Error loading RSVP data:", error);
            setLoadError(
                error?.message || "Failed to load your RSVP. Please try again."
            );
        });
    }, []);

    const pendingUserId = rsvp?.response === "PENDING" ? rsvp.userId : null;
    useEffect(() => {
        if (pendingUserId) {
            saveRsvpDraft(pendingUserId, { step: currentStep, values });
        }
    }, [pendingUserId, currentStep, values]);

    const viewedStep =
        rsvp && rsvp.response !== "DECLINED" ? step.id : undefined;
    useEffect(() => {
        if (viewedStep) track("rsvp_step_viewed", { step: viewedStep });
    }, [viewedStep]);

    // Runs in an effect so that it sees the errors setTouched rendered.
    useEffect(() => {
        if (scrollRequest > 0) scrollToLastInvalidField();
    }, [scrollRequest]);

    const detailsComplete = () =>
        rsvpDetailsSchema.isValidSync(values) &&
        !(directoryOpen && values.joinDirectory === null);

    /** Shows the errors of the details step. Returns whether it is complete. */
    const validateDetails = async () => {
        const failed = new Set<string>();
        try {
            await rsvpDetailsSchema.validate(values, { abortEarly: false });
        } catch (error) {
            if (!(error instanceof Yup.ValidationError)) throw error;
            error.inner.forEach(inner => inner.path && failed.add(inner.path));
        }
        const directoryUnanswered =
            directoryOpen && values.joinDirectory === null;
        if (directoryUnanswered) failed.add("joinDirectory");

        if (failed.size === 0) return true;

        track("rsvp_validation_failed", {
            step: "details",
            fields: [...failed]
        });
        await formik.setTouched(
            Object.fromEntries([...failed].map(f => [f, true]))
        );
        if (directoryUnanswered) {
            // Required only while the directory is open, so not in the schema.
            formik.setFieldError("joinDirectory", "Please select an option");
        }
        setScrollRequest(n => n + 1);
        return false;
    };

    /** Bookings are optional, but a started one must not get lost. */
    const validateTravel = () => {
        if (!bookingPending) return true;
        setBookingError(
            'You started a booking but didn\'t add it. Press "Add booking" or "Clear" first.'
        );
        track("rsvp_validation_failed", {
            step: "travel",
            fields: ["bookings"]
        });
        setScrollRequest(n => n + 1);
        return false;
    };

    const publishDirectory = async () => {
        try {
            await publishDirectoryProfile({
                roles: ["hacker"],
                skills: [values.directorySkill.trim()],
                interests: values.directoryInterests,
                lookingForTeam: values.lookingForTeam === true
            });
            track("rsvp_directory_published", { outcome: "success" });
            setDirectoryFailed(false);
        } catch (error) {
            console.error("Error publishing the directory profile:", error);
            track("rsvp_directory_published", { outcome: "error" });
            setDirectoryFailed(true);
        }
    };

    const submit = async () => {
        if (submitting || !rsvp || !application) return;
        setSubmitting(true);
        try {
            let updated: RSVPInfo;
            try {
                updated = await acceptAdmissionRSVP(buildAcceptRequest(values));
            } catch (error) {
                // A failed answer can arrive after the RSVP has been saved.
                const saved = await loadAdmissionRSVP().catch(() => null);
                if (saved?.response !== "ACCEPTED") throw error;
                updated = saved;
            }
            track("rsvp_accepted");
            clearRsvpDraft(rsvp.userId);

            // The new token carries the attendee role, which /profile needs.
            await postAuthRefresh().catch(error =>
                console.warn("Failed to refresh auth token:", error)
            );
            // Only after the RSVP: a published card cannot be hidden again.
            if (directoryOpen && values.joinDirectory) await publishDirectory();

            setRsvp({ ...updated, response: "ACCEPTED" });
            goTo(steps.length - 1);
        } catch (error: any) {
            console.error("Error submitting RSVP:", error);
            showError(error, "Failed to submit your RSVP. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleNext = async () => {
        if (submitting) return;
        if (step.id === "decision") {
            track("rsvp_accept_started");
            goTo(1);
            return;
        }
        if (step.id === "details" && !(await validateDetails())) return;
        if (step.id === "travel" && !validateTravel()) return;
        if (!isSubmitStep) {
            goTo(currentStep + 1);
        } else {
            await submit();
        }
    };

    const handleGoToStep = async (target: number) => {
        if (submitting || target > maxStep) return;
        if (
            target > currentStep &&
            step.id === "details" &&
            !(await validateDetails())
        ) {
            return;
        }
        // Answers can become incomplete again after a jump back.
        const next =
            steps[target].id === "travel" && !detailsComplete() ? 1 : target;
        // The booking fields start empty when the travel step shows again.
        setBookingPending(false);
        setBookingError("");
        goTo(next);
    };

    const handleDecline = async () => {
        if (submitting || !rsvp) return;
        setSubmitting(true);
        try {
            try {
                await declineAdmissionRSVP();
            } catch (error) {
                const saved = await loadAdmissionRSVP().catch(() => null);
                if (saved?.response !== "DECLINED") throw error;
            }
            track("rsvp_declined");
            clearRsvpDraft(rsvp.userId);
            setRsvp({ ...rsvp, response: "DECLINED" });
            window.scrollTo(0, 0);
        } catch (error: any) {
            console.error("Error declining RSVP:", error);
            showError(error, "Failed to decline your RSVP. Please try again.");
        } finally {
            setDeclineOpen(false);
            setSubmitting(false);
        }
    };

    if (loadError) {
        return (
            <Box component="main" sx={{ pt: 18, px: 3, minHeight: "100dvh" }}>
                <Alert
                    severity="error"
                    action={
                        <Button
                            color="inherit"
                            onClick={() => window.location.reload()}
                        >
                            Try again
                        </Button>
                    }
                >
                    {loadError}
                </Alert>
            </Box>
        );
    }
    if (!rsvp) return <Loading />;
    if (rsvp.response === "DECLINED") return <Declined />;

    return (
        <Box
            component="main"
            className={NO_REPLAY_CLASS}
            sx={{
                position: "relative",
                minHeight: accepted ? "100lvh" : "100dvh",
                pb: "50px"
            }}
        >
            <ErrorSnackbar
                open={errorOpen}
                onClose={() => setErrorOpen(false)}
                message={errorMessage}
            />
            <RegistrationBackground
                background={step}
                shadeColor={step.shadeColor}
                shadeOpacity={0.65}
                stableViewport={accepted}
                next={steps[currentStep + 1] ?? null}
            />
            <Box sx={{ mx: "auto", maxWidth: 1200 }}>
                <RegistrationStepper
                    steps={steps}
                    label="RSVP progress"
                    currentStep={currentStep}
                    maxStep={maxStep}
                    onGoToStep={handleGoToStep}
                />
                <Box
                    sx={{
                        "--registration-title-shadow": step.titleShadowColor,
                        pt: { xs: 3, md: 5 },
                        ...registrationFormSx
                    }}
                >
                    {step.id === "decision" && (
                        <Decision
                            rsvp={rsvp}
                            reimbursement={reimbursement}
                            deadline={deadline}
                            closed={closed}
                        />
                    )}
                    {step.id === "details" && (
                        <Details
                            formik={formik}
                            accentColor={step.color}
                            directoryOpen={directoryOpen}
                        />
                    )}
                    {step.id === "travel" && (
                        <Travel
                            deadline={deadline}
                            bookings={bookings}
                            onBookingsChange={updated => {
                                setBookings(updated);
                                setBookingError("");
                            }}
                            onBookingPendingChange={pending => {
                                setBookingPending(pending);
                                if (!pending) setBookingError("");
                            }}
                            bookingError={bookingError}
                        />
                    )}
                    {step.id === "share" && (
                        <Share
                            pro={rsvp.admittedPro}
                            name={ticketName(application)}
                            onRetryDirectory={
                                directoryFailed
                                    ? async () => {
                                          setSubmitting(true);
                                          await publishDirectory();
                                          setSubmitting(false);
                                      }
                                    : undefined
                            }
                            retryingDirectory={submitting}
                        />
                    )}
                </Box>

                {step.id !== "share" && (
                    <Stack
                        direction="row"
                        justifyContent={
                            step.id === "decision" ? "center" : "space-between"
                        }
                        alignItems="center"
                        flexWrap="wrap"
                        gap={3}
                        sx={{
                            mt: step.id === "decision" ? 4 : 8,
                            mb: 8,
                            mx: 4
                        }}
                    >
                        <NavigationButton
                            text={
                                step.id === "decision"
                                    ? "NO, DECLINE"
                                    : isMobile
                                      ? "BACK"
                                      : steps[currentStep - 1].navLabel
                            }
                            theme={step.buttonTheme}
                            isMobile={isMobile}
                            disabled={submitting}
                            onClick={() => {
                                if (step.id === "decision") {
                                    track("rsvp_decline_clicked");
                                    setDeclineOpen(true);
                                } else {
                                    handleGoToStep(currentStep - 1);
                                }
                            }}
                        />
                        {!closed && (
                            <NavigationButton
                                text={
                                    step.id === "decision"
                                        ? "YES, I'M IN"
                                        : isSubmitStep
                                          ? submitting
                                              ? "SENDING..."
                                              : "CONFIRM RSVP"
                                          : isMobile
                                            ? "NEXT"
                                            : steps[currentStep + 1].navLabel
                                }
                                theme={step.buttonTheme}
                                isMobile={isMobile}
                                pointRight
                                disabled={submitting}
                                onClick={handleNext}
                            />
                        )}
                    </Stack>
                )}
            </Box>

            <ConfirmDialog
                open={declineOpen}
                title="Decline your spot?"
                cancelLabel="Go back"
                confirmLabel="Yes, decline"
                busy={submitting}
                onCancel={() => {
                    track("rsvp_decline_cancelled");
                    setDeclineOpen(false);
                }}
                onConfirm={handleDecline}
            >
                Your spot will go to someone else. You can&apos;t undo this.
            </ConfirmDialog>
        </Box>
    );
};

export default RsvpFlow;
