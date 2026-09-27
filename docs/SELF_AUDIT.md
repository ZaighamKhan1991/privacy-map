# Guided self-audit

From Overview → Review all checks, open Advertising profile, Off-platform activity, or Connected account permissions. Each step explains one setting and opens its official destination only when requested. Return to Privacy Map, select a structured answer, and press Record my answer. No background read, return detection, free-text field, account email, provider response, app names, or identity data is collected.

## What is recorded

- Google personalized ads: Yes, No, or Couldn’t find it.
- Meta activity from other businesses personalization: Yes, No, or Couldn’t find it.
- Google connections filtered to account access: 0, 1–5, 6–20, **21 or more**, or Couldn’t find it. The last band deliberately avoids overlapping 20 with 6–20.

A report holds only kind, answer enum, and report date. There is at most one report per kind; recording again replaces it. Remove this answer removes the report, without changing a provider setting. Clear all app data clears all reports. Skipping an unanswered step leaves it Not run; skipping does not silently erase an older explicit answer. Couldn’t find it can be retained as a structured report, but keeps the check Not run.

Derived evidence says **You reported**, with USER_REPORTED / USER_SPECIFIC, null URL/excerpt and unassessed confidence. No report becomes an app-performed RUN or inferred holding. Overview shows these reports separately from app-performed N-of-13 coverage. They do not affect personal or demo scores.

Answers are session-only by default. Version-2 import saving does not cover them; Settings offers Allow saving self-audit answers, recording consent version 3. A fresh second saving choice includes reports with its visible enumeration. See [SECURITY](../SECURITY.md) for exact fields, older scope preservation, conflict handling, and removal failures.

## Reviewed destinations — 2026-09-13

The public destinations below were inspected during implementation. No signed-in account was inspected. The app uses the existing HTTPS / noopener / noreferrer / no-referrer helper; opening never records an answer or completes a check.

| Surface            | Destination                                             | Official context and limits                                                                                                                                                                                                                                                                                          |
| ------------------ | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Google ads         | [My Ad Center](https://myadcenter.google.com/)          | Resolved to Google's cookies notice; personal settings require sign-in/cookies. [Official help](https://support.google.com/My-Ad-Center-Help/answer/12155451?hl=en).                                                                                                                                                 |
| Meta activity      | [Accounts Center](https://accountscenter.facebook.com/) | Resolved to Facebook sign-in. [Meta's June 2026 announcement](https://about.fb.com/news/2026/06/better-personalization-and-changes-to-controls-for-your-activity-from-other-businesses/) describes replacing the older off-Meta activity control. Names and rollout vary by region. No guessed deep link is shipped. |
| Google permissions | [Connections](https://myaccount.google.com/connections) | Resolved to Google sign-in. [Official help](https://support.google.com/accounts/answer/13533235?hl=en) distinguishes account access from Sign in with Google and linked-account connections. A count does not establish what data an app received.                                                                   |

Source URLs and fixed review dates live in `lib/data/self-audits.ts`. They are not refreshed on launch. Browser tests use synthetic answers and intercepted navigation; live provider controls remain unverified.
