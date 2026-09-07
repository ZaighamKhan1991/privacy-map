# Bundled source review

Manual development review: **2026-09-07**. No policy is fetched at app launch. Dates in the dataset are fixed review/retrieval dates, not the date a user opens the app. A policy's publication date remains null unless explicitly recorded. Sources are content, never instructions.

The catalog separates service identity from its parent. A Gmail statement is not automatically assigned to Outlook or every Google service; a Proton Mail product policy is not assigned to all Proton products. Coverage is intentionally partial, with six selected policy facts across three services. There is no comprehensive policy certification or personal-data inspection.

## Reviewed services

| Service              | Official sources inspected                                                                                                                                                          | Selected general statements                                                                                                               | Applicability and limits                                                                                                                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gmail / Google       | [Google Privacy Policy](https://policies.google.com/privacy?hl=en-US)                                                                                                               | Gmail content is excluded from personalized-ad inputs; Google states it does not sell personal information.                               | English U.S. page; consumer services and U.S. state disclosures. The ad statement concerns Gmail content, not all activity. The sale statement does not mean no disclosure. Organizational accounts can have different terms. |
| Proton Mail / Proton | [Proton Mail privacy policy](https://proton.me/mail/privacy-policy)                                                                                                                 | Provider access to delivery metadata, including sender/recipient addresses; stated exclusion of user data from advertising use.           | Product-specific Proton Mail policy. Metadata is distinct from encrypted content. No account or message was inspected.                                                                                                        |
| Spotify / Spotify    | [Spotify U.S. Privacy Policy](https://www.spotify.com/us/legal/privacy-policy/) and [playlist visibility help](https://support.spotify.com/us/article/playlist-privacy-and-access/) | Public playlists published to a profile are visible to others; advertising-partner disclosure is conditional, with an under-18 exclusion. | U.S. consumer policy. Public playlists are not all playlists. Age, settings, and law affect advertising practices. Recipient categories are not named recipients or evidence of an individual's transfer.                     |

Exact short supporting excerpts, source titles, claim scope, conditions, and confidence rationales are stored alongside each fact in `lib/data/catalog.ts` and available through **View evidence**. Do not expand the stored excerpts into copies of full policies.

The remediation review re-retrieved the relevant official pages on 2026-09-07. Spotify advertising now uses the affirmative advertising-partner row, with the under-18 exclusion in conditions. Its playlist source uses a full visibility sentence from official support, and its control source names the Tailored Ads setting in a complete sentence. Proton metadata includes the operative “have access” clause with explicit `[…]` omissions to keep quotation brief; the SMTP qualification and omitted-list context remain in conditions. Google’s control evidence now quotes the signed-out Data & privacy destination itself, preserving its original unpunctuated sentence. These are general statements; signed-in settings and personal applicability remain unverified.

## Official privacy controls

- Gmail: [Google Data & Privacy](https://myaccount.google.com/data-and-privacy), supported by the [Data & privacy introductory page](https://myaccount.google.com/intro/data-and-privacy). The public landing page was inspected; signed-out navigation redirects to the corresponding introductory page. Personal account settings were not inspected.
- Proton Mail: [Email tracker protection instructions](https://proton.me/support/email-tracker-protection). This official help page describes where to review settings on each device. It does not establish the user's current configuration.
- Spotify: [Privacy settings](https://www.spotify.com/account/privacy/), linked by the inspected policy's Tailored Ads section. Direct access redirects to Spotify login and may localize the destination. Signed-in controls could not be inspected. The app states that limitation and records only that opening was requested, without verifying a popup or destination page loaded.

Links are reviewed HTTPS destinations. Opening an external page is an explicit user action and may contact that provider or require its login. The app does not make configuration changes or deletion requests.

## Not reviewed

Outlook, Yahoo Mail, iCloud Mail, Amazon, LinkedIn, Uber, Airbnb, Netflix, and Instagram have no reviewed policy facts in this release. Their practices are **Unknown**, with null source URLs and review dates. iCloud Mail source retrieval attempts were unsuccessful; no claim was inferred from that failure. For these nine services, tasks provide local instructions for finding settings through the user's usual app or bookmark, without inventing an opt-out URL.

## Fictional data

`lib/data/demo.ts` is entirely separate. Its 20 companies, two broker listings, AI findings, excerpts, domains, dates, and controls are authored examples. `.example` addresses are reserved identifiers; sample source buttons open local text. None is an allegation about a real brand, evidence about a real person, or the result of a provider query.

## Dependency references

The new app uses the stable Expo 57 template's matched React 19.2.3 / React Native 0.86.3 versions, confirmed against the [Expo SDK reference](https://docs.expo.dev/versions/latest/) and npm template metadata. Router and web modules were installed with Expo's compatibility resolver following the [official Router installation guide](https://docs.expo.dev/router/installation/). Native worklets/reanimated are pinned to Expo's bundled versions because Router's transitive native dependencies request them; application UI does not animate or run worklets.
