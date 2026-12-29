import { avatarItems } from "@/app/profile/avatars";
import { Box, FormControl, FormLabel } from "@mui/material";

type AvatarPickerProps = {
    value: string;
    onChange: (id: string) => void;
};

const AvatarPicker = ({ value, onChange }: AvatarPickerProps) => (
    <FormControl component="fieldset" sx={{ width: "100%" }}>
        <FormLabel component="legend" sx={{ mb: 1 }}>
            Choose your avatar
        </FormLabel>
        <Box
            sx={{
                display: "grid",
                gridTemplateColumns: {
                    xs: "repeat(3, 1fr)",
                    sm: "repeat(5, 1fr)"
                },
                gap: 2
            }}
        >
            {avatarItems.map((item, i) => (
                <Box
                    key={item.id}
                    component="label"
                    sx={{
                        position: "relative",
                        display: "grid",
                        placeItems: "center",
                        height: { xs: 130, sm: 170 },
                        borderRadius: 2,
                        cursor: "pointer",
                        backgroundColor: "rgba(0, 0, 0, 0.3)",
                        border: "3px solid transparent",
                        "&:has(:checked)": {
                            borderColor: "#FFF",
                            backgroundColor: "rgba(255, 255, 255, 0.25)"
                        },
                        "&:has(:focus-visible)": {
                            outline: "2px solid #FFF",
                            outlineOffset: 3
                        }
                    }}
                >
                    <Box
                        component="input"
                        type="radio"
                        name="avatarId"
                        value={item.id}
                        checked={value === item.id}
                        onChange={() => onChange(item.id)}
                        aria-label={`Avatar ${i + 1}`}
                        sx={{
                            position: "absolute",
                            inset: 0,
                            opacity: 0,
                            cursor: "pointer"
                        }}
                    />
                    <Box
                        component="img"
                        src={item.src}
                        alt=""
                        sx={{
                            position: "absolute",
                            inset: "8%",
                            width: "84%",
                            height: "84%",
                            objectFit: "contain",
                            pointerEvents: "none"
                        }}
                    />
                </Box>
            ))}
        </Box>
    </FormControl>
);

export default AvatarPicker;
