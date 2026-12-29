import {
    Box,
    Step,
    StepConnector,
    StepLabel,
    Stepper,
    Typography
} from "@mui/material";
import { stepConnectorClasses } from "@mui/material/StepConnector";
import { manrope } from "@/theme/fonts";
import { steps as registrationSteps } from "../constants/registration";
import HorseIcon from "./HorseIcon";
import { STEP_HORSE_POSE } from "./horsePaths";

type RegistrationStepperProps = {
    /** Defaults to the steps of the application form. */
    steps?: readonly { id: string; name: string }[];
    label?: string;
    currentStep: number;
    maxStep: number;
    onGoToStep: (step: number) => void;
};

const RegistrationStepper = ({
    steps = registrationSteps,
    label = "Registration progress",
    currentStep,
    maxStep,
    onGoToStep
}: RegistrationStepperProps) => {
    const atEnd = currentStep === steps.length - 1;

    return (
        <Box component="nav" aria-label={label}>
            <Stepper
                component="ol"
                role="list"
                alternativeLabel
                activeStep={currentStep}
                connector={
                    <StepConnector
                        sx={{
                            [`&.${stepConnectorClasses.alternativeLabel}`]: {
                                top: { xs: 23, sm: 24 },
                                left: {
                                    xs: "calc(-50% + 23px)",
                                    sm: "calc(-50% + 36px)"
                                },
                                right: {
                                    xs: "calc(50% + 23px)",
                                    sm: "calc(50% + 36px)"
                                }
                            },
                            [`& .${stepConnectorClasses.line}`]: {
                                borderColor: "white",
                                borderTopStyle: "dashed",
                                borderTopWidth: 2,
                                borderRadius: 0,
                                opacity: 0.45,
                                transition: "opacity 0.3s ease"
                            },
                            [`&.${stepConnectorClasses.active} .${stepConnectorClasses.line}, &.${stepConnectorClasses.completed} .${stepConnectorClasses.line}`]:
                                {
                                    opacity: 1
                                }
                        }}
                    />
                }
                sx={theme => ({
                    pt: {
                        xs: 16.5,
                        md: 17,
                        lg: "max(140px, calc(7.5vw - 12px))"
                    },
                    px: { xs: 1, sm: 0 },
                    listStyle: "none",
                    "& .MuiStepLabel-root": {
                        zIndex: 1,
                        position: "relative"
                    },
                    "& .MuiStepLabel-iconContainer": {
                        paddingRight: 0,
                        width: "100%"
                    },
                    "& .MuiStepLabel-label.MuiStepLabel-alternativeLabel": {
                        marginTop: "6px",
                        color: "#FFF",
                        textAlign: "center",
                        fontFamily: "var(--font-inter), Inter, sans-serif",
                        fontSize: "12px",
                        fontStyle: "normal",
                        fontWeight: 400,
                        lineHeight: "normal",
                        "&.Mui-active, &.Mui-completed": { color: "white" }
                    },
                    [theme.breakpoints.down("sm")]: {
                        "& .MuiStepLabel-labelContainer": {
                            position: "absolute",
                            width: "1px",
                            height: "1px",
                            overflow: "hidden",
                            clipPath: "inset(50%)",
                            whiteSpace: "nowrap"
                        }
                    }
                })}
            >
                {steps.map((step, i) => {
                    const active = i === currentStep;
                    const clickable = i <= maxStep && !active && !atEnd;

                    return (
                        <Step
                            key={step.id}
                            component="li"
                            aria-current={active ? "step" : undefined}
                            completed={i < currentStep}
                            sx={{ minWidth: 0, px: { xs: 0, sm: 1 } }}
                        >
                            <StepLabel
                                icon={
                                    <Box
                                        component={
                                            clickable ? "button" : "span"
                                        }
                                        type={clickable ? "button" : undefined}
                                        aria-label={
                                            clickable ? step.name : undefined
                                        }
                                        onClick={
                                            clickable
                                                ? () => onGoToStep(i)
                                                : undefined
                                        }
                                        sx={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            width: { xs: "100%", sm: 72 },
                                            height: 48,
                                            mx: "auto",
                                            background: "none",
                                            border: 0,
                                            cursor: clickable
                                                ? "pointer"
                                                : "default",
                                            opacity: i <= maxStep ? 1 : 0.45,
                                            "& svg": {
                                                maxHeight: {
                                                    xs: 20,
                                                    sm: "none"
                                                },
                                                maxWidth: {
                                                    xs: "calc(100% - 8px)",
                                                    sm: "none"
                                                }
                                            },
                                            "&:focus-visible": {
                                                outline: "2px solid white",
                                                outlineOffset: -2
                                            }
                                        }}
                                    >
                                        <HorseIcon
                                            pose={
                                                STEP_HORSE_POSE[i] ?? "gallop"
                                            }
                                            filled={i <= currentStep}
                                            instanceId={`${step.id}-${i}`}
                                        />
                                    </Box>
                                }
                            >
                                {step.name}
                            </StepLabel>
                        </Step>
                    );
                })}
            </Stepper>
            <Typography
                role="status"
                sx={{
                    display: { xs: "block", sm: "none" },
                    width: "fit-content",
                    maxWidth: "calc(100% - 16px)",
                    mx: "auto",
                    mt: 1,
                    px: 1.5,
                    py: 0.25,
                    borderRadius: 1,
                    bgcolor: "rgba(0, 0, 0, 0.6)",
                    textAlign: "center",
                    color: "white",
                    fontFamily: `${manrope.style.fontFamily}, sans-serif`,
                    fontSize: "14px"
                }}
            >
                {`Step ${currentStep + 1} of ${steps.length} · ${steps[currentStep].name}`}
            </Typography>
        </Box>
    );
};

export default RegistrationStepper;
