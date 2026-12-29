import SectionHeader from "@/app/register/general/components/SectionHeader";
import { manrope } from "@/theme/fonts";
import type { RSVPInfo } from "@/util/types";
import { Box, Typography } from "@mui/material";
import Notice from "../components/Notice";
import { trackName } from "../constants";

const textSx = {
    color: "#FFF",
    fontFamily: `${manrope.style.fontFamily}, sans-serif`,
    fontSize: { xs: "18px", sm: "22px" },
    lineHeight: 1.5,
    textWrap: "balance"
};

type DecisionProps = {
    rsvp: RSVPInfo;
    /** Dollars offered, or null when there is nothing to show. */
    reimbursement: number | null;
    deadline: string | null;
    /** Whether the deadline has passed. Declining is still possible. */
    closed: boolean;
};

const Decision = ({ rsvp, reimbursement, deadline, closed }: DecisionProps) => (
    <Box
        sx={{
            px: { xs: 3, md: 6 },
            maxWidth: 900,
            mx: "auto",
            textAlign: "center",
            // Keeps the long title word inside a phone screen.
            "& h1": { fontSize: "min(40px, 5.6vw)" }
        }}
    >
        <SectionHeader title="CONGRATULATIONS!" />
        <Typography sx={textSx}>
            You&apos;ve been accepted to HackIllinois 2027 as a
        </Typography>
        <Typography
            sx={{
                my: 2,
                color: "#FFF",
                fontFamily: "Ultra",
                fontSize: { xs: "34px", sm: "56px" },
                lineHeight: 1.15,
                textShadow: "0 5px 0 var(--registration-title-shadow)"
            }}
        >
            {trackName(rsvp.admittedPro)}
        </Typography>
        {reimbursement !== null && (
            <Typography sx={textSx}>
                with up to <b>${reimbursement}</b> in travel reimbursement
            </Typography>
        )}
        <Box sx={{ mt: 4 }}>
            <Notice>
                {closed ? (
                    <>
                        <b>The RSVP deadline has passed.</b> It was {deadline},
                        so you can no longer accept your spot.
                    </>
                ) : (
                    <>
                        <b>
                            Finish your RSVP{" "}
                            {deadline ? `by ${deadline}` : "as soon as you can"}
                            .
                        </b>{" "}
                        Your spot is only confirmed once you complete every
                        required step.
                        {deadline &&
                            " If you don't finish by the deadline, you will lose your spot."}
                    </>
                )}
            </Notice>
        </Box>
        {!closed && (
            <Typography
                component="h2"
                sx={{ ...textSx, mt: 5, fontWeight: 700, fontSize: "24px" }}
            >
                Will you attend HackIllinois 2027?
            </Typography>
        )}
    </Box>
);

export default Decision;
