"use client";

import React, { useRef, useState } from "react";
import {
    Box,
    FormControl,
    FormHelperText,
    FormLabel,
    Typography
} from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { track } from "@/util/analytics";
import { uploadFile } from "@/util/api";
import { BOX_SHADOW, BOX_SHADOW_HOVER } from "@/theme/shadows";

interface ResumeUploadProps {
    name: string;
    label: string;
    required?: boolean;
    accentColor?: string;
    value?: boolean;
    fileName?: string;
    onUploadSuccess?: (fileName: string) => void | Promise<void>;
    error?: boolean;
    helperText?: string;
    /** The form this is on, for analytics. */
    location?: "registration" | "rsvp";
}

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB (S3 limit)

const ResumeUpload: React.FC<ResumeUploadProps> = ({
    name,
    label,
    required = false,
    accentColor = "#2c2540",
    value: success = false,
    fileName,
    onUploadSuccess,
    error: formikError = false,
    helperText = "",
    location = "registration"
}) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [localError, setLocalError] = useState<string | null>(null);
    const hasError = !!localError || formikError;
    const errorMessage = localError || helperText;

    const handleClick = () => {
        inputRef.current?.click();
    };

    const handleFileChange = async (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file || uploading) return;

        if (file.type !== "application/pdf") {
            track("resume_upload_failed", {
                location,
                reason: "wrong_type"
            });
            setLocalError("Please upload a PDF file.");
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            track("resume_upload_failed", {
                location,
                reason: "too_large"
            });
            setLocalError("File must be under 2 MB.");
            return;
        }

        setLocalError(null);
        setUploading(true);

        try {
            await uploadFile(file);
            track("resume_uploaded", { location });
            await onUploadSuccess?.(file.name);
        } catch {
            setLocalError("Upload failed. Please try again.");
        } finally {
            setUploading(false);
        }
    };

    return (
        <FormControl fullWidth error={hasError}>
            <FormLabel
                sx={{
                    color: "#ffffff",
                    mb: 1,
                    fontWeight: 400
                }}
            >
                <span style={{ marginRight: required ? "14px" : "8px" }}>
                    {label}
                </span>
                {required && (
                    <span
                        style={{
                            color: "#ffffff",
                            position: "absolute",
                            marginLeft: "-13px",
                            fontWeight: 500
                        }}
                    >
                        *
                    </span>
                )}
            </FormLabel>

            <input
                ref={inputRef}
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                style={{ display: "none" }}
                name={name}
            />

            <Box
                component="button"
                type="button"
                disabled={uploading}
                aria-describedby={errorMessage ? `${name}-error` : undefined}
                onClick={handleClick}
                sx={{
                    backgroundColor: "#f0f0f0",
                    borderRadius: "12px",
                    boxShadow: BOX_SHADOW,
                    border: hasError
                        ? "2px dashed #d32f2f"
                        : success
                          ? `2px dashed ${accentColor}`
                          : "2px dashed #c4c4c4",
                    px: 3,
                    py: 4,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    "&:hover": {
                        backgroundColor: "#ffffff",
                        boxShadow: BOX_SHADOW_HOVER
                    }
                }}
            >
                {success ? (
                    <CheckCircleIcon
                        sx={{ fontSize: 40, color: accentColor, mb: 1 }}
                    />
                ) : (
                    <CloudUploadIcon
                        sx={{ fontSize: 40, color: "#999", mb: 1 }}
                    />
                )}

                <Typography
                    component="span"
                    aria-live="polite"
                    sx={{
                        color: "#9E9E9E",
                        textAlign: "center",
                        fontFamily: "var(--font-manrope), Manrope, sans-serif",
                        fontSize: "20px",
                        fontStyle: "normal",
                        fontWeight: 400,
                        lineHeight: "normal",
                        maxWidth: "100%",
                        overflowWrap: "anywhere"
                    }}
                >
                    {uploading
                        ? "Uploading..."
                        : success && !fileName
                          ? "Resume uploaded"
                          : fileName
                            ? fileName
                            : "Click to upload your resume (PDF, max 2 MB)"}
                </Typography>

                {success && !uploading && (
                    <Typography
                        component="span"
                        sx={{
                            fontFamily: "Montserrat, sans-serif",
                            fontSize: "12px",
                            color: accentColor,
                            mt: 0.5
                        }}
                    >
                        {localError
                            ? "Previous upload is still attached."
                            : "Uploaded successfully!"}
                    </Typography>
                )}
            </Box>

            <FormHelperText
                id={`${name}-error`}
                aria-live="polite"
                sx={{ mt: errorMessage ? 0.5 : 0, color: "#ffffff" }}
            >
                {errorMessage}
            </FormHelperText>
        </FormControl>
    );
};

export default ResumeUpload;
