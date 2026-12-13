"use client";

import { track } from "@/util/analytics";
import { captureReferralCode } from "@/util/referral";
import { useEffect } from "react";

// One "opened" event for each code in a browser tab, so a reload or a return
// from sign-in does not count again.
const OPENED_KEY = "referralLinkOpened";

/**
 * Mounted one time in the root layout. When a page loads from a referral link
 * (?ref=<code>, see util/referral.ts), it keeps the code in a cookie for the
 * registration page. It renders nothing.
 */
const ReferralCapture = () => {
    useEffect(() => {
        const code = captureReferralCode();
        if (!code) return;
        try {
            if (sessionStorage.getItem(OPENED_KEY) === code) return;
            sessionStorage.setItem(OPENED_KEY, code);
        } catch {
            // No session storage: send the event anyway.
        }
        track("referral_link_opened", { code });
    }, []);

    return null;
};

export default ReferralCapture;
