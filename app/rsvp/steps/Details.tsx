import SectionHeader from "@/app/register/general/components/SectionHeader";
import CheckboxGroup from "@/components/CheckboxGroupMUI";
import RadioSelectGroup from "@/components/RadioSelectGroupMUI";
import ResumeUpload from "@/components/ResumeUploadMUI";
import TextInput from "@/components/TextInputMUI";
import {
    dietaryRestrictionsOptions,
    directoryInterestOptions,
    OTHER_DIETARY_RESTRICTION,
    shirtSizeOptions
} from "@/util/options";
import { selectDietary } from "@/util/dietary";
import type { RsvpFormValues } from "@/util/types";
import { Box, Grid, Typography } from "@mui/material";
import type { FormikProps } from "formik";
import AvatarPicker from "../components/AvatarPicker";
import Notice from "../components/Notice";

const toOptions = (arr: string[]) => arr.map(s => ({ label: s, value: s }));
const YES_NO = [
    { label: "Yes", value: true },
    { label: "No", value: false }
];

type DetailsProps = {
    formik: FormikProps<RsvpFormValues>;
    accentColor: string;
    /** Whether the hacker directory is open to this hacker. */
    directoryOpen: boolean;
};

const Details = ({ formik, accentColor, directoryOpen }: DetailsProps) => {
    const { values, errors, touched, handleChange, setFieldValue } = formik;

    const field = (name: keyof RsvpFormValues) => ({
        name,
        accentColor,
        error: Boolean(touched[name] && errors[name]),
        helperText: touched[name] ? String(errors[name] ?? "") : ""
    });

    return (
        <Box sx={{ px: { xs: 3, md: 6 }, width: "100%" }}>
            <SectionHeader
                title="YOUR DETAILS"
                description="Tell us a little more before the event."
            />
            <Grid container columnSpacing={3} rowSpacing={{ xs: 3, md: 4 }}>
                <Grid size={{ xs: 12, md: 6 }}>
                    <TextInput
                        {...field("displayName")}
                        label="Display name"
                        sublabel="Other hackers will see this"
                        required
                        value={values.displayName}
                        onChange={handleChange}
                        inputProps={{ maxLength: 100 }}
                    />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                    <TextInput
                        {...field("discordTag")}
                        label="Discord tag"
                        sublabel="Your Discord username"
                        required
                        value={values.discordTag}
                        onChange={handleChange}
                        autoCapitalize="none"
                        spellCheck={false}
                        inputProps={{ maxLength: 64 }}
                    />
                </Grid>
                <Grid size={12}>
                    <TextInput
                        {...field("githubUsername")}
                        label="GitHub username"
                        sublabel="Only the username, not the link"
                        placeholder="octocat"
                        required
                        value={values.githubUsername}
                        onChange={handleChange}
                        autoCapitalize="none"
                        spellCheck={false}
                    />
                </Grid>
                <Grid size={12}>
                    <ResumeUpload
                        name="resume"
                        location="rsvp"
                        label="Updated resume (optional, we already have the one from your application)"
                        accentColor={accentColor}
                        value={Boolean(values.resumeFileName)}
                        fileName={values.resumeFileName}
                        onUploadSuccess={async fileName => {
                            await setFieldValue("resumeFileName", fileName);
                        }}
                    />
                </Grid>
                <Grid size={12}>
                    <RadioSelectGroup
                        {...field("shirtSize")}
                        label="Shirt size"
                        row
                        required
                        options={toOptions(shirtSizeOptions)}
                        value={values.shirtSize}
                        onChange={value => setFieldValue("shirtSize", value)}
                    />
                </Grid>
                <Grid size={12}>
                    <CheckboxGroup
                        {...field("dietaryRestrictions")}
                        label="Food allergies/dietary restrictions"
                        required
                        options={toOptions(dietaryRestrictionsOptions)}
                        value={values.dietaryRestrictions}
                        onChange={value =>
                            setFieldValue(
                                "dietaryRestrictions",
                                selectDietary(values.dietaryRestrictions, value)
                            )
                        }
                    />
                </Grid>
                {values.dietaryRestrictions.includes(
                    OTHER_DIETARY_RESTRICTION
                ) && (
                    <Grid size={12}>
                        <TextInput
                            {...field("otherDietaryRestrictions")}
                            label="What are your other dietary restrictions?"
                            required
                            multiline
                            minRows={2}
                            value={values.otherDietaryRestrictions}
                            onChange={handleChange}
                            inputProps={{ maxLength: 500 }}
                        />
                    </Grid>
                )}
                <Grid size={12}>
                    <AvatarPicker
                        value={values.avatarId}
                        onChange={id => setFieldValue("avatarId", id)}
                    />
                </Grid>
                {directoryOpen && (
                    <>
                        <Grid size={12}>
                            <Typography
                                component="h2"
                                sx={{
                                    mb: 2,
                                    color: "#FFF",
                                    fontFamily: "Ultra",
                                    fontSize: "28px"
                                }}
                            >
                                Hacker directory
                            </Typography>
                            <Notice>
                                Looking for a team? The directory helps admitted
                                hackers find each other. If you join, other
                                hackers can see your name, school and email from
                                your application. You can edit your card later.
                            </Notice>
                        </Grid>
                        <Grid size={12}>
                            <RadioSelectGroup
                                {...field("joinDirectory")}
                                label="Do you want to join the hacker directory?"
                                row
                                required
                                booleanOptions
                                options={YES_NO}
                                value={values.joinDirectory ?? undefined}
                                onChange={value =>
                                    setFieldValue("joinDirectory", value)
                                }
                            />
                        </Grid>
                    </>
                )}
                {directoryOpen && values.joinDirectory && (
                    <>
                        <Grid size={12}>
                            <TextInput
                                {...field("directorySkill")}
                                label="What is your strongest skill?"
                                placeholder="Frontend, soldering, pitching..."
                                required
                                value={values.directorySkill}
                                onChange={handleChange}
                                inputProps={{ maxLength: 50 }}
                            />
                        </Grid>
                        <Grid size={12}>
                            <CheckboxGroup
                                {...field("directoryInterests")}
                                label="What are your project interests? (up to 5)"
                                required
                                options={toOptions(directoryInterestOptions)}
                                value={values.directoryInterests}
                                onChange={value =>
                                    setFieldValue("directoryInterests", value)
                                }
                            />
                        </Grid>
                        <Grid size={12}>
                            <RadioSelectGroup
                                {...field("lookingForTeam")}
                                label="Are you looking for teammates?"
                                row
                                required
                                booleanOptions
                                options={YES_NO}
                                value={values.lookingForTeam ?? undefined}
                                onChange={value =>
                                    setFieldValue("lookingForTeam", value)
                                }
                            />
                        </Grid>
                    </>
                )}
            </Grid>
        </Box>
    );
};

export default Details;
