import {
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle
} from "@mui/material";
import { manrope } from "@/theme/fonts";

type ConfirmDialogProps = {
    open: boolean;
    title: string;
    children: React.ReactNode;
    cancelLabel: string;
    confirmLabel: string;
    busy: boolean;
    onCancel: () => void;
    onConfirm: () => void;
};

const font = `${manrope.style.fontFamily}, sans-serif`;

const ConfirmDialog = ({
    open,
    title,
    children,
    cancelLabel,
    confirmLabel,
    busy,
    onCancel,
    onConfirm
}: ConfirmDialogProps) => (
    <Dialog
        open={open}
        onClose={busy ? undefined : onCancel}
        maxWidth="sm"
        fullWidth
        aria-labelledby="rsvp-dialog-title"
        slotProps={{
            paper: {
                sx: {
                    p: { xs: 1, sm: 2 },
                    borderRadius: 3,
                    backgroundColor: "#3A1420",
                    color: "#FFF"
                }
            }
        }}
    >
        <DialogTitle
            id="rsvp-dialog-title"
            sx={{ fontFamily: "Ultra", fontSize: "24px", color: "#FFF" }}
        >
            {title}
        </DialogTitle>
        <DialogContent
            sx={{ fontFamily: font, fontSize: "17px", lineHeight: 1.6 }}
        >
            {children}
        </DialogContent>
        <DialogActions
            sx={{ gap: 1, flexWrap: "wrap", "& button": { fontFamily: font } }}
        >
            <Button onClick={onCancel} disabled={busy} sx={{ color: "#FFF" }}>
                {cancelLabel}
            </Button>
            <Button
                onClick={onConfirm}
                disabled={busy}
                variant="contained"
                sx={{
                    backgroundColor: "#FFD36B",
                    color: "#3A1420",
                    fontWeight: 700,
                    "&:hover": { backgroundColor: "#FFE09A" }
                }}
            >
                {confirmLabel}
            </Button>
        </DialogActions>
    </Dialog>
);

export default ConfirmDialog;
