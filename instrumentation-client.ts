// Next.js runs this file in the browser before the app starts.
// initAnalytics() only schedules the load of PostHog and returns at once.
import { initAnalytics } from "@/util/analytics";

initAnalytics();
