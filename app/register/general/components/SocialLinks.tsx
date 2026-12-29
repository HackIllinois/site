import { Box, IconButton } from "@mui/material";
import { trackClick } from "@/util/analytics";

const SOCIAL_LINKS = {
    instagram: "https://www.instagram.com/hackillinois/",
    twitter: "https://twitter.com/hackillinois",
    linkedin: "https://www.linkedin.com/company/hackillinois/"
};

const SocialIconButton = ({
    href,
    label,
    network,
    icon,
    placement
}: {
    href: string;
    label: string;
    /** Short name for analytics, for example "instagram". */
    network: string;
    icon: string;
    placement: string;
}) => (
    <IconButton
        component="a"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        {...trackClick(`social_${placement}_${network}`)}
        sx={{
            width: 56,
            height: 62,
            p: 0,
            borderRadius: 0,
            transition: "transform 150ms ease",
            "&:hover": {
                backgroundColor: "transparent",
                transform: "translateY(-2px)"
            }
        }}
    >
        <Box
            component="img"
            src={icon}
            alt=""
            sx={{ width: 56, height: 62, display: "block" }}
        />
    </IconButton>
);

/** Icon links to our social media. `placement` is the page, for analytics. */
const SocialLinks = ({ placement }: { placement: string }) => (
    <Box sx={{ display: "flex", gap: 2, zIndex: 1 }}>
        <SocialIconButton
            href={SOCIAL_LINKS.instagram}
            label="Instagram"
            network="instagram"
            placement={placement}
            icon="/registration/icons/instagram.svg"
        />
        <SocialIconButton
            href={SOCIAL_LINKS.linkedin}
            label="LinkedIn"
            network="linkedin"
            placement={placement}
            icon="/registration/icons/linkedin.svg"
        />
        <SocialIconButton
            href={SOCIAL_LINKS.twitter}
            label="X / Twitter"
            network="x"
            placement={placement}
            icon="/registration/icons/twitter.svg"
        />
    </Box>
);

export default SocialLinks;
