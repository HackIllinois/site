import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/util/api-config";

// The landing form also works without JavaScript: it posts here, this
// forwards the address to Adonix, and the browser goes back to the page.
// Keep the list name in step with FrontierNewsletter.tsx.
const NEWSLETTER_LIST = "hackillinois2027_interest";

export async function POST(request: Request) {
    const form = await request.formData();
    const email = String(form.get("email") ?? "").trim();

    if (email) {
        try {
            await fetch(`${API_BASE_URL}/newsletter/subscribe/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    listName: NEWSLETTER_LIST,
                    emailAddress: email
                }),
                signal: AbortSignal.timeout(8000)
            });
        } catch {
            // Still send the visitor back to the page. With JavaScript on,
            // the form itself shows the error message.
        }
    }

    // 303 so the browser follows with GET. A 307 would repeat the POST
    // against the page and get a 405.
    return NextResponse.redirect(new URL("/#newsletter", request.url), 303);
}
