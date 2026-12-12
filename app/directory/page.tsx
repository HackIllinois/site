"use client";

import { Suspense } from "react";
import { DirectoryGate } from "@/components/HackerDirectory/DirectoryGate";
import { ClosedDirectory } from "@/components/HackerDirectory/directory/ClosedDirectory";
import { DirectoryClient } from "@/components/HackerDirectory/directory/DirectoryClient";
import { PageHeader } from "@/components/HackerDirectory/shell/PageHeader";

export default function DirectoryPage() {
    return (
        <>
            <PageHeader
                title="Directory"
                subtitle="Find teammates by skills, interests and weekend pace, then reach out by email"
            />
            <DirectoryGate>
                {data =>
                    !data.open ? (
                        <ClosedDirectory status={data.me.status} />
                    ) : data.me.status !== "published" ? (
                        // Only people with a published profile can see the directory
                        <ClosedDirectory
                            status={data.me.status}
                            reason="unlisted"
                        />
                    ) : (
                        <Suspense>
                            <DirectoryClient data={data} />
                        </Suspense>
                    )
                }
            </DirectoryGate>
        </>
    );
}
