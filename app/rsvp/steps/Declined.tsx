import SectionHeader from "@/app/register/general/components/SectionHeader";
import SocialLinks from "@/app/register/general/components/SocialLinks";
import RegistrationBackground from "@/components/RegistrationBackground/RegistrationBackground";
import NewsletterSubscription from "@/components/NewsletterSubscription/NewsletterSubscription";
import { registrationBackgrounds } from "@/modules/RegistrationBackgrounds";
import { manrope } from "@/theme/fonts";
import { Box, Typography } from "@mui/material";

const Declined = () => (
    <Box
        component="main"
        sx={{
            "--registration-title-shadow": "rgba(58, 11, 81, 0.8)",
            position: "relative",
            minHeight: "100lvh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 3,
            px: 3,
            py: 16,
            textAlign: "center"
        }}
    >
        <RegistrationBackground
            background={registrationBackgrounds.app_questions}
            shadeColor="#49145F"
            shadeOpacity={0.65}
            stableViewport
        />
        <SectionHeader title="WE'RE SORRY TO SEE YOU GO!" />
        <Typography
            sx={{
                maxWidth: 700,
                color: "#FFF",
                fontFamily: `${manrope.style.fontFamily}, sans-serif`,
                fontSize: "18px",
                lineHeight: 1.6
            }}
        >
            Your RSVP is declined. If you would like to stay up to date with
            HackIllinois, follow our socials or subscribe to our newsletter.
        </Typography>
        <Box sx={{ display: "flex", justifyContent: "center" }}>
            <SocialLinks placement="rsvp_declined" />
        </Box>
        <Box sx={{ width: "100%", maxWidth: 520 }}>
            <NewsletterSubscription />
        </Box>
    </Box>
);

export default Declined;
