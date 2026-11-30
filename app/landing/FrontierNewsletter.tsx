"use client";

import { FormEvent, useState } from "react";
import { track } from "@/util/analytics";
import { subscribe } from "@/util/api";
import styles from "../page.module.scss";

export default function FrontierNewsletter() {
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
            await subscribe("hackillinois2026_interest", email);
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
        <form className={styles.newsletter} onSubmit={submit}>
            <label htmlFor="frontier-email">
                Sign up for the newsletter to get updates!
            </label>
            <input
                id="frontier-email"
                name="email"
                type="email"
                autoComplete="email"
                required
            />
            <button disabled={sending}>
                {sending ? "SUBSCRIBING…" : "SUBSCRIBE"}
            </button>
            <p role="status">{status}</p>
        </form>
    );
}
