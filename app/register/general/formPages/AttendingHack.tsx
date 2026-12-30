import CheckboxGroup from "@/components/CheckboxGroupMUI";
import CheckboxSelect from "@/components/CheckboxSelectMUI";
import RadioSelectGroup from "@/components/RadioSelectGroupMUI";
import TextInput from "@/components/TextInputMUI";
import {
    attributionOptions,
    eventInterestOptions,
    OTHER_PLEASE_SPECIFY,
    OTHER_VC_PLEASE_SPECIFY,
    travelReimbursementOptions,
    vcInvolvementOptions
} from "@/util/options";
import { RegistrationApplicationDraftBodyForm } from "@/util/types";
import { Box, FormLabel, Grid, Link } from "@mui/material";
import { FormikProps } from "formik";
import SectionHeader from "../components/SectionHeader";
import {
    HARDWARE_INTEREST_FORM_URL,
    RESPONSE_LIMITS
} from "../constants/registration";

interface AttendingHackProps {
    formik: FormikProps<RegistrationApplicationDraftBodyForm>;
    accentColor?: string;
}

const toOptions = (arr: string[]) => arr.map(s => ({ label: s, value: s }));

const AttendingHack = ({ formik, accentColor }: AttendingHackProps) => {
    const { values, errors, touched, setFieldValue, setValues, handleChange } =
        formik;

    return (
        <Box sx={{ px: { xs: 3, md: 6 }, width: "100%" }}>
            <SectionHeader
                title="ATTENDING HACKILLINOIS"
                description="Information to help us plan the HackIllinois experience."
            />

            <Grid container columnSpacing={3} rowSpacing={{ xs: 3, md: 4 }}>
                <Grid size={12} id="attribution">
                    <CheckboxGroup
                        name="attribution"
                        label="How did you hear about HackIllinois?"
                        accentColor={accentColor}
                        required
                        options={toOptions(attributionOptions)}
                        value={values.attribution || []}
                        onChange={value => {
                            setValues({
                                ...values,
                                attribution: value,
                                ...(!value.includes(OTHER_PLEASE_SPECIFY) && {
                                    otherAttribution: ""
                                })
                            });
                        }}
                        error={
                            !!touched.attribution && Boolean(errors.attribution)
                        }
                        helperText={
                            touched.attribution
                                ? String(errors.attribution || "")
                                : ""
                        }
                    />
                </Grid>
                {values.attribution?.includes(OTHER_PLEASE_SPECIFY) && (
                    <Grid size={12}>
                        <TextInput
                            name="otherAttribution"
                            label="Please specify how you heard about HackIllinois"
                            accentColor={accentColor}
                            required
                            value={values.otherAttribution || ""}
                            onChange={handleChange}
                            error={
                                !!touched.otherAttribution &&
                                Boolean(errors.otherAttribution)
                            }
                            helperText={
                                touched.otherAttribution
                                    ? errors.otherAttribution
                                    : ""
                            }
                            inputProps={{ maxLength: 200 }}
                        />
                    </Grid>
                )}

                <Grid size={12} id="eventInterest">
                    <CheckboxGroup
                        name="eventInterest"
                        label="Which of these are you most interested in participating in during the hackathon?"
                        accentColor={accentColor}
                        required
                        options={toOptions(eventInterestOptions)}
                        value={values.eventInterest || []}
                        onChange={value => {
                            setValues({
                                ...values,
                                eventInterest: value,
                                ...(!value.includes(OTHER_PLEASE_SPECIFY) && {
                                    otherEventInterest: ""
                                })
                            });
                        }}
                        error={
                            !!touched.eventInterest &&
                            Boolean(errors.eventInterest)
                        }
                        helperText={
                            touched.eventInterest
                                ? String(errors.eventInterest || "")
                                : ""
                        }
                    />
                </Grid>
                {values.eventInterest?.includes(OTHER_PLEASE_SPECIFY) && (
                    <Grid size={12}>
                        <TextInput
                            name="otherEventInterest"
                            label="Please specify what else you are interested in"
                            accentColor={accentColor}
                            required
                            value={values.otherEventInterest || ""}
                            onChange={handleChange}
                            error={
                                !!touched.otherEventInterest &&
                                Boolean(errors.otherEventInterest)
                            }
                            helperText={
                                touched.otherEventInterest
                                    ? errors.otherEventInterest
                                    : ""
                            }
                            inputProps={{ maxLength: 200 }}
                        />
                    </Grid>
                )}

                <Grid size={12}>
                    <RadioSelectGroup
                        name="requestTravelReimbursement"
                        label="Would you like to be considered for travel reimbursement?"
                        accentColor={accentColor}
                        row
                        required
                        booleanOptions
                        options={travelReimbursementOptions.map(option => ({
                            label: option,
                            value: option === "Yes"
                        }))}
                        value={values.requestTravelReimbursement}
                        onChange={value =>
                            setFieldValue("requestTravelReimbursement", value)
                        }
                        error={
                            !!touched.requestTravelReimbursement &&
                            Boolean(errors.requestTravelReimbursement)
                        }
                        helperText={
                            touched.requestTravelReimbursement
                                ? errors.requestTravelReimbursement
                                : ""
                        }
                    />
                </Grid>

                <Grid size={12}>
                    <CheckboxSelect
                        name="travelAcknowledge"
                        label="If you attend HackIllinois, you are responsible for arranging your own transportation and any accommodations outside of the designated overnight venue."
                        accentColor={accentColor}
                        required
                        optionLabel="I understand"
                        value={values.travelAcknowledge}
                        onChange={value =>
                            setFieldValue("travelAcknowledge", value)
                        }
                        error={
                            !!touched.travelAcknowledge &&
                            Boolean(errors.travelAcknowledge)
                        }
                        helperText={
                            touched.travelAcknowledge
                                ? errors.travelAcknowledge
                                : ""
                        }
                    />
                </Grid>

                <Grid size={12} id="vcInvolvement">
                    <CheckboxGroup
                        name="vcInvolvement"
                        label="In what ways would you like to get involved with VCs?"
                        accentColor={accentColor}
                        options={toOptions(vcInvolvementOptions)}
                        value={values.vcInvolvement || []}
                        onChange={value => {
                            setValues({
                                ...values,
                                vcInvolvement: value,
                                ...(!value.includes(
                                    OTHER_VC_PLEASE_SPECIFY
                                ) && { otherVcInvolvement: "" })
                            });
                        }}
                        error={
                            !!touched.vcInvolvement &&
                            Boolean(errors.vcInvolvement)
                        }
                        helperText={
                            touched.vcInvolvement
                                ? String(errors.vcInvolvement || "")
                                : ""
                        }
                    />
                </Grid>
                {values.vcInvolvement?.includes(OTHER_VC_PLEASE_SPECIFY) && (
                    <Grid size={12}>
                        <TextInput
                            name="otherVcInvolvement"
                            label="Please specify how else you would like to get involved with VCs"
                            accentColor={accentColor}
                            required
                            value={values.otherVcInvolvement || ""}
                            onChange={handleChange}
                            error={
                                !!touched.otherVcInvolvement &&
                                Boolean(errors.otherVcInvolvement)
                            }
                            helperText={
                                touched.otherVcInvolvement
                                    ? errors.otherVcInvolvement
                                    : ""
                            }
                            inputProps={{ maxLength: 200 }}
                        />
                    </Grid>
                )}

                <Grid size={12}>
                    <TextInput
                        name="eventSuggestions"
                        label="What new activities, entertainment, workshops, or other additions would you like to see at future events? We welcome any suggestions that could help improve your experience."
                        sublabel="Optional, ~100 words"
                        placeholder="Share your ideas or suggestions with us!"
                        accentColor={accentColor}
                        multiline
                        minRows={3}
                        value={values.eventSuggestions || ""}
                        onChange={handleChange}
                        error={
                            !!touched.eventSuggestions &&
                            Boolean(errors.eventSuggestions)
                        }
                        helperText={
                            touched.eventSuggestions
                                ? errors.eventSuggestions
                                : ""
                        }
                        characterLimit={RESPONSE_LIMITS.eventSuggestions}
                    />
                </Grid>

                <Grid size={12}>
                    <FormLabel
                        component="p"
                        sx={{
                            color: "#FFF",
                            m: 0,
                            fontFamily:
                                "var(--font-manrope), Manrope, sans-serif",
                            fontSize: "16px",
                            fontStyle: "normal",
                            fontWeight: 400,
                            lineHeight: "normal"
                        }}
                    >
                        Interested in building a hardware project during the
                        hackathon? Fill out this{" "}
                        <Link
                            href={HARDWARE_INTEREST_FORM_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{
                                color: "inherit",
                                fontWeight: 600,
                                textDecorationColor: "currentColor"
                            }}
                        >
                            brief interest form
                        </Link>{" "}
                        to let us know what components you’d like to use! Your
                        responses will help us determine what hardware to source
                        and make available during the event.
                    </FormLabel>
                </Grid>
            </Grid>
        </Box>
    );
};

export default AttendingHack;
