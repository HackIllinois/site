"use client";

import { DirectoryGate } from "@/components/HackerDirectory/DirectoryGate";
import { EditProfile } from "@/components/HackerDirectory/form/EditProfile";
import { YourProfile } from "@/components/HackerDirectory/profile/YourProfile";
import { PageHeader } from "@/components/HackerDirectory/shell/PageHeader";

export default function DirectoryProfilePage() {
    return (
        <>
            <PageHeader
                narrow
                title="Your Profile"
                subtitle="Your directory card, project goals and team status. Nothing goes live until you publish."
            />
            <DirectoryGate>
                {data =>
                    // No profile yet: go straight to the form instead of a "create" button.
                    data.me.status === "none" ? (
                        <EditProfile data={data} />
                    ) : (
                        <YourProfile data={data} />
                    )
                }
            </DirectoryGate>
        </>
    );
}
