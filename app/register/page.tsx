import { REFERRAL_PARAM, parseReferralCode } from "@/util/referral";
import { redirect } from "next/navigation";

export default async function RegisterIndexPage({
    searchParams
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    // Keep the code of a referral link on the URL (see util/referral.ts).
    const raw = (await searchParams)[REFERRAL_PARAM];
    const code = parseReferralCode(Array.isArray(raw) ? raw[0] : raw);
    redirect(
        code
            ? `/register/general?${REFERRAL_PARAM}=${code}`
            : "/register/general"
    );
}
