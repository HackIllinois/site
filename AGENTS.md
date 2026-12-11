# AGENTS.md

Instructions for coding agents working in this repo.

## What this repo is right now

This is the HackIllinois attendee-facing site: Next.js 15 (App Router), React 19, TypeScript (strict), SCSS, MUI, npm.

- Changes merged to `main` deploy to the `site` Cloudflare Worker, which serves both `hackillinois.org` and `register.hackillinois.org`.

Related repos, all under the `HackIllinois` GitHub org:

- `adonix`: the backend API this site calls.
- `hype-site`: the pre-event site (`hype.hackillinois.org`, previously redirected to from `hackillinois.org`).
- `site-2026`: the archived 2026 site, served at `2026.hackillinois.org`.

## Commands

```sh
npm install        # also installs the Husky pre-commit hook
npm run dev        # dev server on http://localhost:3000
npm run build      # production build
npm run lint       # next lint, then prettier --check
npm run format     # prettier --write
npx tsc --noEmit   # typecheck
```

To verify a change, run `npm run lint` and `npx tsc --noEmit`, then load the affected page in the dev server.

Some pages have Playwright suites in `tests/<page>/`, run with `npm run test:<page>` (for example `test:travel`). The configs do not start a server, so start one first and point the suite at it with that page's base URL variable, for example `TRAVEL_BASE_URL=http://localhost:3000 npm run test:travel`. They use the locally installed Chrome.

## Directory map

- `app/`: the live routes — landing page, `register/`, `rsvp/`, `profile/`, `ctf/`, `challenge/`, `judges/`, `mentors/`, `prizes/`, `travel/`, `faq/`, `legal/`.
- `components/`: shared components (`Navbar`, `Footer`, `Form`, `EventCountdown`, `StaffCard`, `GradientButton`, the MUI-wrapping form inputs, etc.).
- `util/`: the API client (`api.ts`, `api-config.ts`), shared types (`types.ts`), form validation and select options.
- `hooks/`: shared React hooks.
- `modules/`: static data (footer links; schools, majors, states and countries for form dropdowns).
- `theme/`: the MUI theme and `next/font` definitions.
- `public/`: static assets, grouped by page.
- `design-reference/`: design exports for reference. Not imported by code.

The import alias `@/*` maps to the repo root, for example `@/components/Navbar/Navbar`.

## Conventions

- Prettier settings: 4-space indent, double quotes, semicolons, no trailing commas, no parentheses around a single arrow function argument. Run `npm run format` instead of formatting by hand.
- Each component lives in its own folder as `Name/Name.tsx` with its styles beside it, normally `Name.module.scss`.
- Add `"use client"` only to components that need state, effects or browser APIs.
- MUI, Formik and Yup are used throughout (registration, profile, forms). Some plain pages are still styled with SCSS modules.
- Unused imports are a lint error. Prefix intentionally unused variables and arguments with `_`.
- Put images in `public/<page>/` and reference them by path.

## Talking to the backend (Adonix)

- The API origin comes from the `NEXT_PUBLIC_API_BASE_URL` environment variable. It is read once, in `util/api-config.ts`, and exported as `API_BASE_URL` with no trailing slash.
- Import `API_BASE_URL` wherever the origin is needed. Do not hardcode `adonix.hackillinois.org`, and do not read `process.env.NEXT_PUBLIC_API_BASE_URL` anywhere else.
- Defaults are committed in `.env.development` (used by `next dev`) and `.env.production` (used by `next build`).
- To point at a local Adonix, create `.env.local` containing `NEXT_PUBLIC_API_BASE_URL=http://localhost:3000`. That file is gitignored.
- The value is inlined at build time, so restart the dev server or rebuild after changing it. If it is unset, `util/api-config.ts` throws on import.
- Make API calls through `util/api.ts`. Add a function there for a new endpoint instead of calling `fetch` from a component, and put request and response types in `util/types.ts`.
- `requestv2` throws the error body on a non-OK response and redirects to GitHub login when the token is missing or invalid.
- Newsletter list names passed to `subscribe()` are free-form strings. Adonix creates a list for any name it has not seen, so a typo silently creates a new list. The current lists are `hackillinois2027_interest` and `2027_applicants` (`GeneralRegistration.tsx`, `NewsletterSubscription.tsx`, `FrontierNewsletter.tsx`). Change the year each season.

## Analytics (PostHog)

The site sends product analytics to PostHog: what visitors view, click and complete. It is for visitor behavior only. Do not add events for system health (API errors, load failures, performance).

- Settings come from `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` and `NEXT_PUBLIC_POSTHOG_HOST`, read once in `util/analytics-config.ts`. With an empty token, nothing loads and nothing is sent; that is the default in `.env.development`.
- `instrumentation-client.ts` starts PostHog. `components/Analytics/Analytics.tsx`, mounted in the root layout, sends the click and section events.
- Analytics must never slow or break a page. `posthog-js` is not in the page bundle: `util/analytics.ts` loads it as a separate file when the browser is idle, and events wait in a short queue until it is ready. Import only types from `posthog-js`; a normal import adds about 125 kB to the first load of every page. If the file or the PostHog host is blocked, the page works as usual and the events are dropped.
- Use only the helpers in `util/analytics.ts`. They do nothing when analytics is off, and they never throw. Do not `await` anything for analytics.
- Every event is in the `AnalyticsEvents` type in `util/analytics.ts`. To add one, add it to that type, then call `track("event_name", { ... })`. Do not call `posthog.capture` directly.
- To record clicks on a link or button, spread `{...trackClick("id")}` on it and add the id to `CtaId`. No handler is needed.
- To record that a visitor scrolled to a section, spread `{...trackSection("id")}` on it and add the id to `SectionId`.
- The landing page has two layouts: desktop (`app/landing/FrontierExperience.tsx`) and phone (`app/landing/MobileLanding.tsx`, `MobileSaloon.tsx`). Give the same section and click ids to both. PostHog adds the device type to each event, so the ids do not need a suffix.
- Page views and page leaves are automatic, but only when the URL path changes. A step that changes only state, the hash or the query string needs its own event.
- Never send what a person typed or chose: no names, emails, essays, field values or file names. Field names and counts are fine. The user id is the only identifier (`identifyUser`).
- PostHog also records clicks by itself (autocapture: the clicked element, its text and attributes) and click positions (heatmaps). Autocapture is on for the public pages and off for the pages in `SIGNED_IN_PAGES` in `util/analytics.ts`, because there the text of a clicked option is an answer. Add each new page that has a form or shows personal data to that list. These settings are in the `posthog.init` call; do not leave them to the PostHog project settings.
- Session replay hides typed text in inputs and the value shown in a MUI `Select`. Any other element that shows personal data needs `className={NO_REPLAY_CLASS}`. The registration review step, `/rsvp`, `/profile-setup` and `/profile` already have it.
- `middleware.ts` sends one event itself, `login_redirected`, because that redirect happens before page code runs.
- To see events locally, put a token in `.env.local` and open a page with `?__posthog_debug=true`. The console then shows each event.
- `posthog-js` drops events from automated browsers, so the Playwright suites send nothing.
- If you change what is collected, update section 2.3 of the privacy policy in `app/legal/content.ts`.

## Referral links

Staff make referral links on the admin site, in the form `hackillinois.org/?ref=<code>`, for people outside HackIllinois to share. The site's part is in `util/referral.ts`:

- A page that loads with `?ref=<code>` keeps the code in the cookie `referral_code` for 30 days (`components/ReferralCapture`, and `middleware.ts` for redirects that happen before page code runs). A newer code replaces an older one.
- When the visitor is signed in on the registration page, `claimPendingReferral()` in `util/api.ts` sends the code to Adonix (`POST /referral/claim/`). The code in the URL wins over the code in the cookie. Adonix keeps the first claim for each applicant and ignores a code that does not exist.
- Keep `?ref=` on the URL through each redirect on the way to the form (`middleware.ts`, `app/register/page.tsx`, `authenticate()`). A cookie does not go with a visitor who moves from an in-app browser to the phone's browser; the URL does.
- Google refuses sign-in inside the Instagram and TikTok apps. `middleware.ts` sends those visitors to `/open-in-browser`, which gives them a link, with the code, to open in Safari or Chrome.

## Gotchas

- `npm run lint` runs ESLint only on `app/` and `components/` (Next's default `eslint.dirs`). Files in `util/`, `hooks/`, `theme/` and `modules/` are linted only by the pre-commit hook, and only when staged. Prettier and `tsc` do cover the whole repo.
- The pre-commit hook runs `lint-staged`, which applies ESLint fixes and Prettier to staged files, so committed content can differ from what was staged.

## Git, CI and deployment

- Branch from `main` and open a pull request against `main`.
- Two checks run on each pull request:
    - `lint`: GitHub Actions, `npm ci` then `npm run lint` on Node 20.
    - `Workers Builds: site`: Cloudflare builds the branch with OpenNext and comments a preview URL on the pull request.
- Merging to `main` deploys to the `site` Cloudflare Worker (`wrangler.json`, `open-next.config.ts`). Do not run `wrangler deploy` by hand.

## Boundaries

- `.env.development` and `.env.production` are committed and hold public values only. Anything prefixed `NEXT_PUBLIC_` is shipped to the browser, so never put a secret in one.
- Do not edit `package-lock.json` by hand. Change dependencies with `npm install`.
- Do not replace or remove the PDFs and sponsor assets in `public/` unless asked.
