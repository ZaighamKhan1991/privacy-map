# Privacy Map conventions

- Work in this repository root. Routing lives only in `app/`; reusable UI in `components/`; state, datasets, schemas, and calculations in `lib/`.
- Node 22.14+ (22.x), or 24+. Use npm and preserve `package-lock.json`. Match React, React Native, and Expo using Expo's supported version set and `npx expo install`.
- Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e`, `npx expo install --check`, `npx expo-doctor`, and `npm run build:web` for relevant changes. Browser tests require Chrome. Native-device behavior has not been verified.
- Format source with Prettier (`npm run format`). Do not edit generated `dist/`, caches, or test artifacts.
- Keep real catalog data and fictional demo data separate. All bundled data and persisted state must pass strict runtime schemas. Do not use demo findings to fill missing personal results.
- Personal selection means **Added by you**, not a verified account. A policy describes a general practice, not a confirmed personal data holding or transfer.
- Real policy claims require an inspected official source, a short excerpt, review date, applicability, and limitations. Unknown fields stay unknown. Never reset review dates on app launch.
- Demo observations, actions, scores, sources, and dates stay explicitly fictional. Use `.example` domains and local sample instructions.
- Scores are versioned illustrative calculations for the demo only. Personal scores remain null. Deduplicate findings, exclude unsupported or identity-mismatched claims, and show missing assessment coverage.
- Persist only selected personal company IDs and task status after opt-in. Clear only app-owned storage. Surface read/write/delete failures.
- Action completion is self-reported. Opening links is not completion; marking done does not prove deletion or change scores.
- Keep graph relationships evidence-backed. Policy edges are separate from the subject graph and name recipient categories only when the policy supports them.
- Do not add login, inbox access, analytics, live scans, backend services, or unused SDKs to v0.1. Do not deploy, commit, or push without the user's instruction.
