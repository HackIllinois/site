"use client";

import { DirectoryGate } from "@/components/HackerDirectory/DirectoryGate";
import { EditProfile } from "@/components/HackerDirectory/form/EditProfile";
import { PageHeader } from "@/components/HackerDirectory/shell/PageHeader";

export default function EditDirectoryProfilePage() {
    return (
        <>
            <PageHeader
                narrow
                title="Edit Profile"
                subtitle="Change what other hackers see. Nothing goes live until you save it."
            />
            <DirectoryGate>{data => <EditProfile data={data} />}</DirectoryGate>
        </>
    );
}
