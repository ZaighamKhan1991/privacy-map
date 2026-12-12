# Privacy Map

Explore what public records say about selected companies, review contact signals on your device, and see what remains unknown.

Privacy Map is a TypeScript / React / Expo Web application. It separates dated public facts, user-confirmed selections, uncertain mail-based inferences and fictional demonstrations. It never treats a sender as proof of an account or scores a person's privacy.

![Privacy Map fictional demo: company relationships](docs/images/demo-map.png)

_The screenshot uses only the bundled fictional demo. It is not an account scan or evidence of real data sharing._

## Try it locally

Use Node 22.14+ in the 22.x line, or Node 24+.

```sh
npm ci
npm run web
```

Choose **Explore demo** for a walkthrough without an account, API key or private data. File import is optional and local. Gmail access is a separate, explicit opt-in requiring Google OAuth setup; it is not needed for the demo. The complete [user guide](docs/USER_GUIDE.md) covers setup, consent, feature status and troubleshooting.

## Technical review

| Area            | Implementation and evidence                                                                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data boundaries | Strict Zod schemas, separate fictional/public/imported data, explicit batch confirmation and bounded parsers. [Design](docs/ARCHITECTURE.md)                |
| Storage         | Separate consent for manual selections and confirmed imports; pending queues stay in memory; visible failure and conflict handling. [Security](SECURITY.md) |
| Classification  | Conservative English rules, frozen synthetic held-out cases and preserved failure analysis. [Evaluation](docs/CLASSIFIER_V2.md)                             |
| Interface       | Responsive evidence tables, keyboard navigation and an accessible alternative to the relationship graph. [QA history](docs/QA.md)                           |
| Verification    | Type checks, lint, unit tests, web build and browser journeys; a separate workflow checks classifier provenance. [CI](.github/workflows/quality.yml)        |

## How data moves

```mermaid
flowchart LR
  A[Local file or optional Gmail headers] --> B[Bounded parsing and strict validation]
  B --> C[Session-only suggestion queue]
  C --> D[Explicit user confirmation]
  D --> E[Workspace reducer]
  E --> F[Evidence views]
  E --> G[Storage adapter]
  H[Separate saving consent] --> G
  P[Dated public catalog] --> F
  S[Fictional demo] --> F
```

Public records and inferred holdings remain distinct in the view. No backend receives imported files. Optional Gmail requests contact Google only after user action. Details and tradeoffs are in [architecture](docs/ARCHITECTURE.md) and [contribution notes](docs/CONTRIBUTIONS.md).

## Evaluation and limits

The documented synthetic held-out evaluation recognized **3 of 56 positive examples (5.4%)**, with **0 false positives among 26 negative examples**, after the conservative classifier rewrite. This exposes a substantial recall limitation; zero observed false positives in this small corpus does not establish a population guarantee. See the [full report and before/after results](docs/CLASSIFIER_V2.md). The fixtures have not been retuned for this documentation update.

The published history contains a combined classifier/test-set snapshot, so Git cannot establish historical evaluation independence. The provenance workflow enforces separation after that explicitly documented [baseline exception](docs/PROVENANCE.md).

This is a rule-based application, not a validated ML model or exposure scanner. Public breach matching cannot establish that a person was affected. Native-device behavior, live Gmail scale validation and several planned import features remain unverified or incomplete. [Feature status](docs/USER_GUIDE.md), [verification history](docs/QA.md) and [security limitations](SECURITY.md) retain the detailed boundaries, including known dependency advisories.

## Development checks

```sh
npm run typecheck
npm run lint
npm test
npm run check:classifier-provenance
npx expo install --check
npx expo-doctor
npm run test:e2e  # includes web build; local runs use installed Chrome
```

CI installs Playwright Chromium and runs all three configured viewport projects. It does not read a real mailbox, refresh public datasets or deploy the app. Historical QA counts are not a claim that the latest CI run passed; inspect the Actions run for its result.

## Source and license boundaries

Public source review and attribution live in [sources](docs/SOURCES.md), [breaches](docs/BREACHES.md) and [trackers](docs/TRACKERS.md). The bundled Tracker Radar sample has separate **CC BY-NC-SA 4.0** terms. No general code license has been selected; public visibility does not grant an open-source license. Existing third-party notices remain applicable.
