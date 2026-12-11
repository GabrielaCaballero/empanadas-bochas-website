// Runs in the browser before the page becomes interactive (a Next.js
// convention, see node_modules/next/dist/docs/.../instrumentation-client.md).
// Starts PostHog, the product analytics tool: daily/weekly/monthly unique
// visitors, which pages people land on, what they click, and the shop ->
// cart -> checkout -> paid funnel. See docs/analytics.md.
//
// Does nothing until NEXT_PUBLIC_POSTHOG_KEY is set (in .env.local for local
// testing, and in Vercel's environment variables for the live site).
import posthog from "posthog-js";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

if (key) {
  try {
    posthog.init(key, {
      // Sent through our own domain (see the /ingest rewrite in
      // next.config.ts) so ad blockers don't silently drop the data.
      api_host: "/ingest",
      ui_host: "https://us.posthog.com",
      // Current recommended settings: records a page view on every
      // navigation, including ones that don't reload the page.
      defaults: "2025-05-24",
      // Clicks on links and buttons are recorded automatically. What people
      // TYPE (names, emails, addresses) never is.
      autocapture: true,
      // No screen recordings: the checkout page has addresses and phone
      // numbers on it.
      disable_session_recording: true,
    });
  } catch (err) {
    console.error("Analytics failed to start", err);
  }
}
