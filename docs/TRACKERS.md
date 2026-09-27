# Public website requests snapshot

Company details → Explore public website requests shows a **separate public-context graph**, not the user's browsing or a map of their account data. Each retained resource sample connects an exact website domain to a tracker domain with the label **loads requests to · reported in this snapshot**, then lists the tracker owner supplied by the dataset. It does not establish disclosure of account-holder data, sales, or model training. Nothing is fetched when opening this section.

## Source and licence

[DuckDuckGo Tracker Radar](https://github.com/duckduckgo/tracker-radar), Copyright 2020 Duck Duck Go, Inc., licenses the **data** under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), not a permissive commercial licence. The upstream [LICENSE at the bundled revision](https://github.com/duckduckgo/tracker-radar/blob/a736b501227797f47ac46d15a3da4b0aabac9157/LICENSE) was inspected before bundling. Attribution, non-commercial, and share-alike terms apply to this derived snapshot. This is not a licence change for the rest of the app; commercial use of the snapshot would need a suitable licence or replacement dataset. No DuckDuckGo logo or mark is bundled as an asset.

`lib/data/trackers.ts` carries this attribution and licence URL in its header, runtime-validated metadata, and the fixed retrieval date **2026-09-13**. Its upstream revision is `a736b501227797f47ac46d15a3da4b0aabac9157`, dated **2026-08-28**. That is the upstream commit date, **not** a per-request observation date. Retrieval is not a live scan or a claim that requests still occur.

The derivative selects eight US tracker records: google-analytics.com, googletagmanager.com, doubleclick.net, facebook.net, scorecardresearch.com, amazon-adsystem.com, adnxs.com, and adsrvr.org. It retains only domain, owner name, and sorted unique `resources[].exampleSites`: **32,537 exact site/tracker pairs** in this snapshot. See the [upstream data model](https://github.com/duckduckgo/tracker-radar/blob/a736b501227797f47ac46d15a3da4b0aabac9157/docs/DATA_MODEL.md). Top initiators, prevalence, cookies, URLs, patterns, full request data and other upstream fields are discarded. This is a limited sample, not the complete Tracker Radar dataset.

## Exact matching and limits

Matching strips **exactly one leading `www.` from each retained example site**, then uses exact equality with the company domain. `www.site.example` can therefore match `site.example`; `shop.site.example` cannot. No registrable-domain reduction, arbitrary subdomain stripping, suffix matching, lowercasing or trailing-dot cleanup is performed. Query input is not normalized. Uppercase and trailing-dot queries remain unmatched. An absent match means **no exact site match in this limited sample**, not no trackers. Country, timing, login state, consent settings and sampling affect observed website behavior. A public page request is adjacent context, never an observation of the user's account or browser.

Public request edges have their own strict validator requiring site, tracker, owner, revision and retrieval-date binding to the validated snapshot. They are not accepted by the subject relationship validator. SOLD_TO and TRAINED_ON stay rejected; no response-recipient relationship is created. Tracker owners are not used for catalog ownership grouping. Matches are derived and never persisted, scored, counted as app-performed checks, or merged into policy/holding evidence.

## Reach and lookup cost — 2026-09-20

Of 32,537 example-site entries, **15,377 (47.3%)** begin with `www.`. All those observations can now match their one-prefix-stripped site. Some already had a bare-site entry for the same tracker: normalization adds **5,500 previously unavailable site/tracker pairs**, with duplicate pairs collapsed. These are pair counts, not unique companies or proof of current requests. No snapshot was refreshed or regenerated, and retrieval/revision/licence metadata is unchanged.

`createPublicRequestLookup` validates and copies the full snapshot once, builds a private map, and returns fresh edge objects from bound site/tracker/owner/revision/date fields. The default lookup is built at module load; neither a display call nor a matched row re-parses the snapshot. External/untrusted edge validation still strictly checks the supplied snapshot and all bindings using the same one-prefix normalization. Mutating a caller’s input after lookup construction cannot change the validated map.

On the same machine, a warmed 20-call measurement changed from **10.062 ms median / 10.394 ms max** to **under 0.01 ms median** for an unmatched site, and from **59.881 ms median / 70.438 ms max** to **under 0.01 ms median** for the five matches on `ballotpedia.org`. These timings exclude the one-time validation/index build and are illustrative, not a speed guarantee. The brief’s older 7-match/82.9 ms measurement was not reproduced; the current five-match baseline is used for both sides. A schema-method spy separately verifies 100 repeated lookup pairs cause zero revalidations; see [QA](QA.md).

## Manual refresh only

```sh
npm run trackers:refresh
npm run format
npm run typecheck
npm test
```

The explicit developer command fetches fixed public GitHub metadata, checks the upstream licence text, then pins eight fixed US files to the returned revision. No user domains, identity, credentials or app state are sent. Each response has a 30-second timeout and 32 MiB bound (512 KiB for metadata/licence), redirects are rejected, and source values are only selected as data. Strict domain/owner/schema/uniqueness checks and bounds run before atomic replacement of the previous snapshot. The larger upstream resource arrays are bounded at 100,000 and output site lists at 100,000 per tracker. A changed licence, invalid record, timeout or oversized response fails without replacing the previous snapshot. Review upstream changes before accepting the refresh; do not reset dates on launch.

No runtime/build/test/CI code invokes this command. No new runtime dependency is used. Tests use a synthetic snapshot for edge-forgery/exact-match failures, and synthetic personal selections against this real public snapshot for browser display. These do not verify a current live website or personal data transfer.
