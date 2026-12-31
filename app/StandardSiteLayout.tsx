"use client";
import { EventCountdownPill } from "@/components/EventCountdown/EventCountdown";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { ThemeProvider } from "@mui/material/styles";
import theme from "@/theme";

export default function StandardSiteLayout({
    children
}: {
    children: React.ReactNode;
}) {
    return (
        <AppRouterCacheProvider>
            <ThemeProvider theme={theme}>
                {children}
                <EventCountdownPill
                    startDateTime="2027-02-26T12:00:00-06:00"
                    endDateTime="2027-03-01T06:00:00-06:00"
                />
            </ThemeProvider>
        </AppRouterCacheProvider>
    );
}
