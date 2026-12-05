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
                    data.open ? (
                        <Suspense>
                            <DirectoryClient data={data} />
                        </Suspense>
                    ) : (
                        <ClosedDirectory status={data.me.status} />
                    )
                }
            </DirectoryGate>
        </>
    );
}
