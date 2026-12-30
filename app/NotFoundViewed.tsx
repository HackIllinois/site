"use client";

import { track } from "@/util/analytics";
import { useEffect, useRef } from "react";

/** Sends `not_found_viewed` one time when the "Page not found" page shows. */
export default function NotFoundViewed() {
    const sent = useRef(false);

    useEffect(() => {
        // The ref stops a second send when React runs effects twice in development.
        if (sent.current) return;
        sent.current = true;
        track("not_found_viewed");
    }, []);

    return null;
}
