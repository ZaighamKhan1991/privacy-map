# Connect Gmail · v0.3

This adds an optional, user-triggered Gmail header read to the existing local-file importer. No Gmail file download is needed for this option. App-owner Google Cloud setup is required before it can connect to a real account. The implementation was tested using intercepted Google responses; live OAuth and a real mailbox have not been verified.

## Set up your private test app

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or select a project you control.
2. In the API Library, enable **Gmail API** for that project.
3. Configure **Google Auth Platform / OAuth consent screen**. Set the application name, support email, and developer contact. For a personal test, use an External app in Testing and add your Gmail address as a test user. Workspace organizations may restrict consent; respect their administrator's settings.
4. Under Data Access / Scopes, request only `https://www.googleapis.com/auth/gmail.metadata`. This reads metadata, including headers, but not message bodies. Do not add Gmail modify, send, full-mail, or readonly-body scopes for this feature.
5. Create an OAuth client with application type **Web application**. In **Authorized JavaScript origins**, add the exact app origin you use, such as `http://localhost:8081`. If you use the exported preview, add `http://127.0.0.1:4173` too. Origins include the scheme and port, with no path. Register alternate development ports separately. A public host needs HTTPS and its own origin configuration.
6. Copy the public **client ID**, which ends in `.apps.googleusercontent.com`. This browser token flow does not use a client secret or a redirect callback route. Do not paste a secret, password, access token, or refresh token into the app or `EXPO_PUBLIC` configuration.
7. Start Privacy Map with `npm run web`. Go to **Settings → Connect Gmail**. Paste the client ID into the setup field. This field lasts only for that page session.
8. Alternatively, copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_GOOGLE_CLIENT_ID` to the public client ID. Restart Expo after changing it. For a production export, rebuild after changing the value. `.env.local` is ignored by Git; the client ID itself is public and is included in the browser bundle.
9. Click **Connect Gmail** to load Google's authorization library, then **Choose Google account** to open the account/permission popup. Use the test account you configured. After granting metadata access, choose **Read Gmail headers** to actually read mail.

Google's console labels and verification requirements can change. Follow its current [OAuth client setup guidance](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) when the screens differ. Do not publish an unverified test configuration as a completed public integration. Google's scope reference classifies `gmail.metadata` as restricted; review the required verification, permitted use, security, and security-assessment rules before public distribution. This includes checking this privacy-reporting use case against Google's approved application types and reviewing local storage protection for derived data. No Google approval or verification has been obtained by this implementation. [Scope requirements](https://developers.google.com/workspace/gmail/api/auth/scopes), [Workspace user-data policy, including Gmail](https://developers.google.com/workspace/workspace-api-user-data-developer-policy).

If setup fails, check that Gmail API is enabled, the account is listed as a test user, and the current origin exactly matches the client configuration. Use **Change Google connection setup** to correct the public client ID after a failed sign-in. Popup blocking, denied permission, expired access, and API failures have visible messages; the app never retries with a broader permission.

## What the user controls

- **Inbox** (default) or **All mail**. All mail includes archived and sent messages; spam and trash are excluded. Inbox misses archived relationships.
- Maximum **100** (default), **500**, or **1,000** messages. The API's returned order is used; there is no promise of chronological coverage or a complete history. The metadata scope does not allow the Gmail `q` search parameter, so this implementation does not claim date-filtered search. [Messages list API](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/list).
- Google permission is requested only after explicit clicks. Granting permission does not start a read. Every read requires the Read Gmail headers button; there is no automatic refresh or background scanner.
- Suggestions go into the same explicit confirm/reject queue as file imports, including v0.4's exact bulk preview. A new read replaces pending suggestions, preserves reviewed domains, and does not auto-add companies. Signal unions drive separately labeled holdings estimates, not verified observations of holdings. Choosing another account uses the same personal workspace; account email addresses/identifiers are not retained to separate those sources.
- Gmail suggestions are labeled **Found through your Gmail connection**, with read date, count, folder/limit, and uncertainty. File-import suggestions retain **Found in your own export**. Already confirmed evidence is not silently overwritten by a later source.
- **Cancel Gmail read** stops in-flight requests and adds no partial result. **Forget this import** also clears pending suggestions and the summary. It does not remove confirmed companies/rejections or revoke permission.
- The existing separate **Save import details** choice explicitly applies to both mail sources. Without it, Gmail-derived selections and decisions are session-only even if Remember is enabled. With it, confirmed domain/signal/count/date/scope metadata and rejection decisions can be saved unencrypted on this device. The Gmail screen discloses the current setting before connection and reading. The queue is always session-only. No account address, token, message ID, subject, or body is stored.

## Disconnect and delete

**Disconnect and revoke Google access** immediately clears the app's temporary token and cancels requests, then asks Google to revoke the app's authorization. The screen reports success only if Google's callback confirms it. Revocation can affect every scope previously granted to this app's client ID. If it fails or times out, use **Manage Google account permissions** to remove the app yourself.

Leaving the import page, switching source/mode, or reloading clears the token and cancels work in this page. This local cleanup does not itself revoke Google's remembered permission. After the page has closed there is no retained token to use for revocation; use [Google account connections](https://myaccount.google.com/connections). There are no stored refresh tokens, offline access, or automatic token renewal.

Revoking Google access does not delete previously confirmed domain suggestions. Remove a company, turn off saving, or use **Clear all app data** as appropriate. Clearing app data does not delete original messages, browser history, or Google's authorization record. These controls have separate purposes and are labeled accordingly.

## Implementation choices and boundaries

`lib/gmail/auth.web.ts` uses Google's supported browser token model. A public client ID and a short-lived in-memory access token allow direct REST/CORS access to Gmail. There is no application server, client secret, token persistence, or refresh-token store. This deliberately replaces the earlier roadmap's proposed server boundary for the narrower, interactive-only feature. A future server/background integration still needs a separately designed credential boundary. [Google browser token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model).

The SDK is loaded from `https://accounts.google.com/gsi/client` only after Connect Gmail is clicked. Merely opening the app or the Gmail setup view does not load it. The SDK runs in the page and is trusted Google code; after it is loaded, its own behavior is governed by Google. This is not the same network/privacy claim as a completely offline file import. The app does not contact AI, analytics, or a Privacy Map backend.

The app requests only `gmail.metadata`, sets `include_granted_scopes: false`, and rejects missing or broader-than-requested scope responses. It does not request identity/profile scopes. Tokens remain in a closure outside React/workspace state, storage, URLs, and application logs. Expiry, cancellation, denied permission, popup closure/blocking, abandoned authorization, and stale callbacks have explicit handling. Failure strings are controlled app text; Google error bodies are not displayed.

`lib/gmail/api.ts` pages through `users/me/messages` and fetches individual messages with `format=metadata`, `metadataHeaders=From,Subject`, and a partial response limited to `id,payload(headers(name,value))`. No message bodies, attachments, snippets, profile, history, or label-management APIs are called. Scope permission is broader than the selected headers/folder, which is disclosed to users. [Messages get API](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/get).

Requests use bearer Authorization headers, `credentials: omit`, `cache: no-store`, `redirect: error`, and no referrer. Each response is capped at 128 KiB and requests time out after 20 seconds. There are four detail requests at a time, at most 1,000 distinct messages, and at most 20 listing pages. Reaching a message/page cap preserves successfully processed results with a visible limited-coverage notice; repeated page tokens still fail without partial results. No automatic retries or larger-scope fallbacks are used.

From and Subject are processed transiently with the existing conservative sender/domain exclusions and English subject classifier. IDs and page tokens exist only during the read. Result schemas retain a strict optional Gmail origin containing kind, folder, and chosen limit. An absent origin still means the older file format. Existing v2 records remain readable by this version. Older app versions will reject Gmail-extended records rather than reinterpret them as file evidence.

A header trace still does not verify a service account, current data holding, transfer, breach, or AI exposure. It is a starting point for further investigation. Personal scores remain unassessed. Native Gmail access is not implemented.

## Testing and remaining work

`tests/gmail.test.ts` covers request scope/fields, pagination and limits, malformed/excluded senders, safe failures, bounded responses, aborts, confirmation, provenance, and saved-state projection. `tests/gmail-auth.test.ts` covers narrow consent, rejection, popup errors, stale callbacks, expiry, and revocation. `e2e/gmail.spec.ts` intercepts Google's SDK/API with synthetic data to exercise the rendered flow at three widths and check request boundaries and storage.

Mocks do not verify Google's real popup behavior, project settings, consent screen, API enablement, CORS, Workspace administrator restrictions, or successful revocation of a real grant. A private test with a configured client and explicit account-holder consent remains necessary. Native devices, real touch, VoiceOver/TalkBack, Safari/Firefox, and public deployment are still unverified. Read [QA.md](QA.md) for recorded results and [SECURITY.md](../SECURITY.md) for data handling.
