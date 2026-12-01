import { isAuthenticated, loadSubmission, registrationAlive } from "@/util/api";
import { RegistrationApplicationSubmitted } from "@/util/types";
import { track } from "@/util/analytics";
import { LOCAL_AUTH_ENABLED } from "@/util/api-config";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export const useRegistrationAuth = ({
    /** If enabled, wil always redirect to /registration-closed */
    isClosed = false,
    /** If enabled, this will redirect to /registration-closed if registration is closed. */
    isProtected = true,
    shouldLoadSubmission = false
}: {
    isClosed?: boolean;
    isProtected?: boolean;
    shouldLoadSubmission?: boolean;
}) => {
    const router = useRouter();
    const pathname = usePathname();
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [authenticated, setAuthenticated] = useState(false);
    const [submission, setSubmission] =
        useState<RegistrationApplicationSubmitted | null>(null);

    // This hook guards the registration form and the pro track challenge.
    const trackClosed = () => {
        if (pathname.startsWith("/challenge")) {
            track("challenge_gate_blocked", { reason: "closed" });
        } else {
            track("registration_blocked", { reason: "closed" });
        }
    };

    const handleLoad = async () => {
        if (isClosed) {
            trackClosed();
            router.push("/registration-closed");
            return;
        }
        if (isProtected && !LOCAL_AUTH_ENABLED) {
            try {
                const alive = await registrationAlive();
                if (!alive) {
                    trackClosed();
                    router.push("/registration-closed");
                    return;
                }
            } catch {
                setLoadError(
                    "Could not check if registration is still active; please try again later."
                );
                return;
            }
        }

        const isAuthenticatedResult = await isAuthenticated().catch(() => {
            setLoadError("Could not check your sign-in. Please try again.");
            return false;
        });
        if (!isAuthenticatedResult) {
            setIsLoading(false);
            setAuthenticated(false);
            return;
        }
        setAuthenticated(true);
        if (typeof window !== "undefined") {
            sessionStorage.removeItem("googleAuthRedirectAttempted");
        }

        try {
            if (shouldLoadSubmission) {
                const submissionData = await loadSubmission();
                setSubmission(submissionData);
            }
        } catch (error: any) {
            if (error?.error !== "NotFound")
                setLoadError(
                    "Could not load your application. Please try again."
                );
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        handleLoad();
    }, []);

    return {
        isLoading,
        loadError,
        authenticated,
        submission
    };
};
