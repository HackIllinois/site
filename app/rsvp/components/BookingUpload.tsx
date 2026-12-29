"use client";

import TextInput from "@/components/TextInputMUI";
import { BOX_SHADOW, BOX_SHADOW_HOVER } from "@/theme/shadows";
import { track } from "@/util/analytics";
import { deleteTravelBooking, uploadTravelBooking } from "@/util/api";
import type { TravelBooking } from "@/util/types";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import DeleteIcon from "@mui/icons-material/Delete";
import {
    Box,
    Button,
    FormControl,
    FormHelperText,
    FormLabel,
    Grid,
    IconButton,
    Stack,
    Typography
} from "@mui/material";
import { useEffect, useRef, useState } from "react";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB (Adonix limit)

// By extension, because browsers often report no type for HEIC photos.
const CONTENT_TYPES: Record<string, string> = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    heic: "image/heic",
    heif: "image/heif"
};
const ACCEPT = Object.keys(CONTENT_TYPES)
    .map(extension => `.${extension}`)
    .join(",");

const contentTypeOf = (file: File) =>
    CONTENT_TYPES[file.name.split(".").pop()?.toLowerCase() ?? ""];

/** "120" or "120.50" in cents, or null if it is not a positive amount. */
const toCents = (amount: string) => {
    if (!/^\d{1,5}(\.\d{1,2})?$/.test(amount.trim())) return null;
    return Math.round(Number(amount) * 100) || null;
};

const formatAmount = (cents: number) => `$${(cents / 100).toFixed(2)}`;

const buttonSx = {
    px: 3,
    color: "#FFF",
    borderColor: "#FFF",
    fontSize: "17px",
    textTransform: "none",
    fontFamily: "var(--font-manrope), Manrope, sans-serif",
    "&:hover": { backgroundColor: "rgba(255,255,255,0.15)" },
    "&.Mui-disabled": {
        color: "rgba(255,255,255,0.7)",
        borderColor: "rgba(255,255,255,0.7)"
    }
};

type BookingUploadProps = {
    bookings: TravelBooking[];
    onChange: (bookings: TravelBooking[]) => void;
    /** Whether a booking is started but not added yet. */
    onPendingChange: (pending: boolean) => void;
    error?: string;
};

type FieldErrors = { file?: string; date?: string; amount?: string };

const BookingUpload = ({
    bookings,
    onChange,
    onPendingChange,
    error
}: BookingUploadProps) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);
    const [date, setDate] = useState("");
    const [amount, setAmount] = useState("");
    const [errors, setErrors] = useState<FieldErrors>({});
    const [uploading, setUploading] = useState(false);
    const [removing, setRemoving] = useState<string | null>(null);

    const pending = Boolean(file || date || amount);
    useEffect(() => onPendingChange(pending), [pending]);

    const clear = () => {
        setFile(null);
        setDate("");
        setAmount("");
        setErrors({});
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const chosen = event.target.files?.[0];
        event.target.value = "";
        if (!chosen) return;
        if (!contentTypeOf(chosen)) {
            track("rsvp_booking_upload_failed", { reason: "wrong_type" });
            setErrors({ file: "Please choose a PDF or an image." });
            return;
        }
        if (chosen.size > MAX_FILE_SIZE) {
            track("rsvp_booking_upload_failed", { reason: "too_large" });
            setErrors({ file: "File must be 10 MB or smaller." });
            return;
        }
        setErrors({});
        setFile(chosen);
    };

    const handleAdd = async () => {
        const cents = toCents(amount);
        const found: FieldErrors = {
            ...(!file && { file: "Choose your booking confirmation." }),
            ...(!date && { date: "Enter the date you booked." }),
            ...(!cents && { amount: "Enter an amount, for example 120.50." })
        };
        setErrors(found);
        if (!file || !date || !cents) return;

        setUploading(true);
        try {
            const booking = await uploadTravelBooking(file, {
                expenseDate: date,
                requestedAmountCents: cents,
                contentType: contentTypeOf(file),
                fileName: file.name.slice(-200)
            });
            track("rsvp_booking_uploaded");
            onChange([...bookings, booking]);
            clear();
        } catch {
            track("rsvp_booking_upload_failed", { reason: "error" });
            setErrors({ file: "Upload failed. Please try again." });
        } finally {
            setUploading(false);
        }
    };

    const handleRemove = async (id: string) => {
        setRemoving(id);
        try {
            await deleteTravelBooking(id);
            onChange(bookings.filter(booking => booking.id !== id));
        } catch {
            setErrors({ file: "Could not remove the booking. Try again." });
        } finally {
            setRemoving(null);
        }
    };

    const fileError = errors.file ?? error;

    return (
        <Box>
            {bookings.length > 0 && (
                <Box
                    component="ul"
                    aria-label="Uploaded bookings"
                    sx={{ listStyle: "none", p: 0, m: 0, mb: 3 }}
                >
                    {bookings.map(booking => (
                        <Box
                            component="li"
                            key={booking.id}
                            sx={{
                                display: "flex",
                                alignItems: "center",
                                gap: 2,
                                mb: 1,
                                px: 2,
                                py: 1,
                                borderRadius: 2,
                                backgroundColor: "#FFF",
                                color: "#000",
                                fontFamily:
                                    "var(--font-manrope), Manrope, sans-serif"
                            }}
                        >
                            <Box sx={{ flex: 1, overflowWrap: "anywhere" }}>
                                {booking.originalFileName ?? "Booking"}
                            </Box>
                            <Box>
                                {formatAmount(booking.requestedAmountCents)}
                            </Box>
                            {booking.status === "pending" && (
                                <IconButton
                                    aria-label={`Remove ${booking.originalFileName ?? "booking"}`}
                                    disabled={removing !== null}
                                    onClick={() => handleRemove(booking.id)}
                                >
                                    <DeleteIcon />
                                </IconButton>
                            )}
                        </Box>
                    ))}
                </Box>
            )}

            <Grid container columnSpacing={3} rowSpacing={3}>
                <Grid size={12}>
                    <FormControl fullWidth error={Boolean(fileError)}>
                        <FormLabel sx={{ mb: 1 }}>
                            {bookings.length > 0
                                ? "Add another booking"
                                : "Booking confirmation (only if your travel requires one)"}
                        </FormLabel>
                        <input
                            ref={inputRef}
                            type="file"
                            name="bookingFile"
                            accept={ACCEPT}
                            onChange={handleFileChange}
                            style={{ display: "none" }}
                        />
                        <Box
                            component="button"
                            type="button"
                            disabled={uploading}
                            onClick={() => inputRef.current?.click()}
                            aria-describedby={
                                fileError ? "booking-file-error" : undefined
                            }
                            sx={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                px: 3,
                                py: 4,
                                borderRadius: "12px",
                                border: fileError
                                    ? "2px dashed #d32f2f"
                                    : "2px dashed #c4c4c4",
                                backgroundColor: "#f0f0f0",
                                boxShadow: BOX_SHADOW,
                                cursor: "pointer",
                                "&:hover": {
                                    backgroundColor: "#ffffff",
                                    boxShadow: BOX_SHADOW_HOVER
                                }
                            }}
                        >
                            <CloudUploadIcon
                                sx={{ fontSize: 40, color: "#767676", mb: 1 }}
                            />
                            <Typography
                                component="span"
                                sx={{
                                    color: "#595959",
                                    fontFamily:
                                        "var(--font-manrope), Manrope, sans-serif",
                                    fontSize: "20px",
                                    maxWidth: "100%",
                                    overflowWrap: "anywhere"
                                }}
                            >
                                {file
                                    ? file.name
                                    : "Click to choose a file (PDF or image, max 10 MB)"}
                            </Typography>
                        </Box>
                        <FormHelperText
                            id="booking-file-error"
                            aria-live="polite"
                        >
                            {fileError}
                        </FormHelperText>
                    </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                    <TextInput
                        name="bookingDate"
                        label="Date you booked"
                        type="date"
                        placeholder=""
                        value={date}
                        onChange={e => setDate(e.target.value)}
                        error={Boolean(errors.date)}
                        helperText={errors.date}
                    />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                    <TextInput
                        name="bookingAmount"
                        label="Cost in USD"
                        placeholder="120.50"
                        inputMode="decimal"
                        value={amount}
                        onChange={e => setAmount(e.target.value)}
                        error={Boolean(errors.amount)}
                        helperText={errors.amount}
                    />
                </Grid>
            </Grid>
            <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
                <Button
                    type="button"
                    variant="outlined"
                    onClick={handleAdd}
                    disabled={uploading}
                    sx={buttonSx}
                >
                    {uploading ? "Uploading..." : "Add booking"}
                </Button>
                {pending && (
                    <Button
                        type="button"
                        variant="text"
                        onClick={clear}
                        disabled={uploading}
                        sx={buttonSx}
                    >
                        Clear
                    </Button>
                )}
            </Stack>
        </Box>
    );
};

export default BookingUpload;
