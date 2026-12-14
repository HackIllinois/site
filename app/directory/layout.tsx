import type { ReactNode } from "react";
import { DirectoryProvider } from "@/components/HackerDirectory/DirectoryProvider";
import { DirectoryShell } from "@/components/HackerDirectory/shell/DirectoryShell";
import "@/components/HackerDirectory/hacker-directory.scss";

export default function DirectoryLayout({ children }: { children: ReactNode }) {
    return (
        <DirectoryProvider>
            <DirectoryShell>{children}</DirectoryShell>
        </DirectoryProvider>
    );
}
