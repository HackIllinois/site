import { Typography } from "@mui/material";
import { manrope } from "@/theme/fonts";

interface SectionHeaderProps {
    title: string;
    description?: string;
}

/** Page title + italic section description shared by the registration steps. */
const SectionHeader = ({ title, description }: SectionHeaderProps) => (
    <>
        <Typography
            variant="h4"
            component="h1"
            sx={{
                mt: 2,
                mb: description ? 1 : 2,
                fontFamily: "Ultra",
                color: "#ffffff",
                fontSize: "40px",
                fontStyle: "normal",
                fontWeight: 400,
                lineHeight: "normal",
                letterSpacing: "3px",
                textShadow: "0 6px 0 var(--registration-title-shadow)"
            }}
        >
            {title}
        </Typography>
        {description && (
            <Typography
                sx={{
                    mb: 3,
                    color: "#FFF",
                    fontFamily: `${manrope.style.fontFamily}, sans-serif`,
                    fontStyle: "normal",
                    fontWeight: 400,
                    fontSize: "16px",
                    lineHeight: "normal"
                }}
            >
                {description}
            </Typography>
        )}
    </>
);

export default SectionHeader;
