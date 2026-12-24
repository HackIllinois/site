"use client";

import { FormEvent, useState } from "react";
import { track } from "@/util/analytics";
import { subscribe } from "@/util/api";
import styles from "../page.module.scss";

export default function FrontierNewsletter({
    className = styles.newsletter,
    fieldClassName = styles.newsletterField
}: {
    className?: string;
    /** The box around the email input and button. */
    fieldClassName?: string;
}) {
    const [sending, setSending] = useState(false);
    const [status, setStatus] = useState("");
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (sending) return;
        const form = event.currentTarget;
        const email = String(new FormData(form).get("email") ?? "").trim();
        setSending(true);
        setStatus("");
        try {
            await subscribe("hackillinois2027_interest", email);
            track("newsletter_submitted", {
                location: "landing",
                outcome: "success"
            });
            form.reset();
            setStatus("You’re on the list!");
        } catch {
            track("newsletter_submitted", {
                location: "landing",
                outcome: "error"
            });
            setStatus("We couldn’t subscribe you. Please try again.");
        } finally {
            setSending(false);
        }
    }
    return (
        <form
            className={className}
            method="post"
            action="/api/newsletter"
            onSubmit={submit}
        >
            <label htmlFor="frontier-email">
                Sign up for the newsletter to get updates!
            </label>
            <div className={fieldClassName}>
                <input
                    id="frontier-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="Email"
                    required
                />
                <button disabled={sending}>
                    {sending ? "SUBSCRIBING…" : "SUBSCRIBE"}
                </button>
            </div>
            <p role="status">{status}</p>
        </form>
    );
}
