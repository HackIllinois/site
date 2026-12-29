import { Box } from "@mui/material";
import { manrope } from "@/theme/fonts";

/** A dark panel that keeps important text readable on the scene art. */
const Notice = ({ children }: { children: React.ReactNode }) => (
    <Box
        role="note"
        sx={{
            px: { xs: 2, sm: 3 },
            py: 2,
            borderRadius: 2,
            backgroundColor: "rgba(0, 0, 0, 0.45)",
            color: "#FFF",
            fontFamily: `${manrope.style.fontFamily}, sans-serif`,
            // globals.scss sets a font on every element.
            "& *": { fontFamily: "inherit" },
            fontSize: { xs: "16px", sm: "18px" },
            lineHeight: 1.5,
            textAlign: "left"
        }}
    >
        {children}
    </Box>
);

export default Notice;
